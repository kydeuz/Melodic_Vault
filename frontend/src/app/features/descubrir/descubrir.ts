import {
  Component, HostListener, OnInit, OnDestroy, AfterViewInit,
  ElementRef, ViewChildren, QueryList, inject, signal
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ArtistaService } from '../../core/services/artista.service';
import { AuthService } from '../../core/services/auth';
import { Artista } from '../../core/models/artista.model';
import { FeedEstado } from '../../core/services/feed-estado';

@Component({
  selector: 'app-descubrir',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './descubrir.html',
  styleUrl: './descubrir.scss'
})
export class Descubrir implements OnInit, AfterViewInit, OnDestroy {
  private readonly artistaService = inject(ArtistaService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly feed = inject(FeedEstado);
  private idARestaurar: number | null = null;
  private restaurando = false;

  @ViewChildren('artistCard') tarjetas!: QueryList<ElementRef<HTMLElement>>;

  artistas = signal<Artista[]>([]);
  paginaActual = signal(0);
  totalPaginas = signal(0);
  cargando = signal(false);
  error = signal('');
  firmandoArtistaId = signal<number | null>(null);

  sonidoActivado = signal(false);
  artistaSonando = signal<number | null>(null);

  private observador?: IntersectionObserver;
  private temporizadores = new Map<HTMLElement, number>();
  private audioContext: AudioContext | null = null;
  private osciladores: OscillatorNode[] = [];
  private temporizadorDemo: number | null = null;
  private temporizadorFin: number | null = null;
  private audioActual: HTMLAudioElement | null = null;
  private manejarBucleAudio: (() => void) | null = null;

  ngOnInit(): void {
    this.sonidoActivado.set(this.feed.sonidoActivado);
    if (this.feed.artistas.length > 0) {
      this.artistas.set(this.feed.artistas);
      this.paginaActual.set(this.feed.pagina);
      this.totalPaginas.set(this.feed.totalPaginas);
      this.idARestaurar = this.feed.ultimoId;
      this.restaurando = this.idARestaurar !== null;
    } else {
      this.cargarArtistas();
    }
  }

  ngAfterViewInit(): void {
    this.observador = new IntersectionObserver(
      entradas => this.procesarVisibilidad(entradas),
      { threshold: [0, 0.7, 1] }
    );

    this.tarjetas.changes.subscribe(() => this.observarTarjetas());
    this.observarTarjetas();

    if (this.restaurando && this.idARestaurar !== null) {
      const id = this.idARestaurar;
      setTimeout(() => {
        document.querySelector(`[data-artist-id="${id}"]`)
          ?.scrollIntoView({ block: 'start', behavior: 'instant' });
        setTimeout(() => (this.restaurando = false), 300);
      }, 0);
    }
  }

  cargarArtistas(): void {
    if (this.cargando()) return;
    if (this.totalPaginas() > 0 && this.paginaActual() >= this.totalPaginas()) return;

    this.cargando.set(true);
    this.error.set('');
    this.artistaService.obtenerArtistas(this.paginaActual(), 10).subscribe({
      next: respuesta => {
        this.artistas.update(lista => [...lista, ...respuesta.content]);
        this.paginaActual.set(respuesta.number + 1);
        this.totalPaginas.set(respuesta.totalPages);
        this.feed.artistas = this.artistas();
        this.feed.pagina = this.paginaActual();
        this.feed.totalPaginas = this.totalPaginas();
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al cargar artistas:', err);
        this.error.set('No se pudieron cargar los artistas. Verifica la conexión con el servidor.');
        this.cargando.set(false);
      }
    });
  }

  private observarTarjetas(): void {
    if (!this.observador || !this.tarjetas) return;

    this.tarjetas.forEach(tarjeta => {
      const elemento = tarjeta.nativeElement;
      this.observador!.unobserve(elemento);
      this.observador!.observe(elemento);
    });
  }

  private procesarVisibilidad(entradas: IntersectionObserverEntry[]): void {
    for (const entrada of entradas) {
      const tarjeta = entrada.target as HTMLElement;
      const id = Number(tarjeta.dataset['artistId']);

      const cumpleCondicion =
        entrada.isIntersecting && entrada.intersectionRatio >= 0.7;

        if (cumpleCondicion && !this.restaurando) {
            this.feed.ultimoId = id;
          }
        if (cumpleCondicion && this.sonidoActivado()) {
        if (!this.temporizadores.has(tarjeta) && this.artistaSonando() !== id) {

          const temporizador = window.setTimeout(() => {
            this.temporizadores.delete(tarjeta);

            if (this.sonidoActivado() && tarjeta.isConnected) {
              this.reproducirArtista(id, tarjeta);
            }
          }, 700);

          this.temporizadores.set(tarjeta, temporizador);
        }
      } else {
        this.cancelarTemporizador(tarjeta);

        if (this.artistaSonando() === id) {
          this.detenerAudio();
        }
      }
    }
  }

  private cancelarTemporizador(tarjeta: HTMLElement): void {
    const temporizador = this.temporizadores.get(tarjeta);

    if (temporizador !== undefined) {
      window.clearTimeout(temporizador);
      this.temporizadores.delete(tarjeta);
    }
  }

  async activarSonido(): Promise<void> {
    this.sonidoActivado.update(valor => !valor);

       if (!this.sonidoActivado()) {
      this.feed.sonidoActivado = false;
      this.detenerAudio();
      this.temporizadores.forEach(t => window.clearTimeout(t));
      this.temporizadores.clear();
      return;
    }

    try {
      this.audioContext ??= new AudioContext();
      await this.audioContext.resume();
      this.observarTarjetas();
    } catch (err) {
      console.error('No se pudo activar el sonido:', err);
      this.sonidoActivado.set(false);
    }
   this.feed.sonidoActivado = this.sonidoActivado();

  }

  urlClip(artista: Artista): string | null {
    if (!artista.clipUrl) return null;

    if (/^https?:\/\//i.test(artista.clipUrl)) {
      return artista.clipUrl;
    }

    return `http://localhost:8080${artista.clipUrl.startsWith('/') ? '' : '/'}${artista.clipUrl}`;
  }

  private async reproducirArtista(id: number, tarjeta: HTMLElement): Promise<void> {
    if (!this.sonidoActivado()) return;

    const artista = this.artistas().find(a => a.id === id);
    if (!artista) return;

    this.detenerAudio();
    this.artistaSonando.set(id);

    const audio = tarjeta.querySelector('audio') as HTMLAudioElement | null;

    if (artista.clipUrl && audio) {
      this.audioActual = audio;

      try {
        const inicio = Math.max(0, artista.clipInicioSeg || 0);
        audio.currentTime = inicio;

        this.manejarBucleAudio = () => {
          if (audio.currentTime >= inicio + 15) {
            audio.currentTime = inicio;
          }
        };

        audio.addEventListener("timeupdate", this.manejarBucleAudio);
        await audio.play();
      } catch (err) {
        console.error('No se pudo reproducir el clip:', err);
        this.detenerAudio();
      }
    } else {
      await this.reproducirMelodiaDemo();
    }
  }

  private async reproducirMelodiaDemo(): Promise<void> {
    try {
      this.audioContext ??= new AudioContext();
      await this.audioContext.resume();

      const notas = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 392];

      let indice = 0;

      const tocarNota = () => {
        if (!this.audioContext || !this.sonidoActivado()) return;

        const oscilador = this.audioContext.createOscillator();
        const volumen = this.audioContext.createGain();

        oscilador.type = 'triangle';
        oscilador.frequency.value = notas[indice++ % notas.length];

        volumen.gain.setValueAtTime(0.001, this.audioContext.currentTime);
        volumen.gain.linearRampToValueAtTime(0.09, this.audioContext.currentTime + 0.04);
        volumen.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.28);

        oscilador.connect(volumen);
        volumen.connect(this.audioContext.destination);

        oscilador.start();
        oscilador.stop(this.audioContext.currentTime + 0.3);
        this.osciladores.push(oscilador);
      };

      tocarNota();
      this.temporizadorDemo = window.setInterval(tocarNota, 300);

      this.temporizadorFin = window.setTimeout(() => {
        this.detenerAudio();
      }, 15000);
    } catch (err) {
      console.error('No se pudo reproducir la melodía:', err);
      this.detenerAudio();
    }
  }

  private detenerAudio(): void {
    if (this.audioActual) {
      if (this.manejarBucleAudio) {
        this.audioActual.removeEventListener("timeupdate", this.manejarBucleAudio);
        this.manejarBucleAudio = null;
      }
      this.audioActual.pause();
      this.audioActual.currentTime = 0;
      this.audioActual = null;
    }

    if (this.temporizadorDemo !== null) {
      window.clearInterval(this.temporizadorDemo);
      this.temporizadorDemo = null;
    }

    if (this.temporizadorFin !== null) {
      window.clearTimeout(this.temporizadorFin);
      this.temporizadorFin = null;
    }

    this.osciladores.forEach(oscilador => {
      try { oscilador.stop(); } catch { }
    });
    this.osciladores = [];

    this.artistaSonando.set(null);
  }

  @HostListener('window:scroll')
  detectarScroll(): void {
    const cercaDelFinal =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 300;

    if (cercaDelFinal && !this.cargando()) {
      this.cargarArtistas();
    }
  }

  firmar(artista: Artista): void {
    if (!this.auth.estaAutenticado()) {
      localStorage.setItem('melodic_vault_firma_pendiente', String(artista.id));
      this.router.navigate(['/mi-perfil']);
      return;
    }

    if (this.firmandoArtistaId() !== null) return;

    this.firmandoArtistaId.set(artista.id);
    this.error.set('');

    this.artistaService.firmar(artista.id).subscribe({
      next: respuesta => {
        this.artistas.update(lista =>
          lista.map(a =>
            a.id === artista.id
              ? {
                  ...a,
                  miNumero: respuesta.numero,
                  firmas: respuesta.total,
                  meta: respuesta.meta,
                  canalHabilitado: respuesta.canalHabilitado
                }
              : a
          )
        );
        this.feed.artistas = this.artistas();
        this.firmandoArtistaId.set(null);
      },
      error: err => {
        this.error.set(err.error?.error ||
          'No se pudo registrar tu firma. Inténtalo nuevamente.');
        this.firmandoArtistaId.set(null);
      }
    });
  }

  porcentajeFirmas(artista: Artista): number {
    if (!artista.meta) return 0;
    return Math.min((artista.firmas / artista.meta) * 100, 100);
  }

  ngOnDestroy(): void {
    this.detenerAudio();

    this.temporizadores.forEach(t => window.clearTimeout(t));
    this.temporizadores.clear();

    this.observador?.disconnect();
    this.audioContext?.close();
  }
}
