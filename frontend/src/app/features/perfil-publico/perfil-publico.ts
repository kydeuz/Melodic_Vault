import {
  Component, DestroyRef, OnInit, OnDestroy,
  inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap, timeout, catchError, EMPTY } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ArtistaService } from '../../core/services/artista.service';
import { ArtistaDetalle } from '../../core/models/artista.model';

@Component({
  selector: 'app-perfil-publico',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './perfil-publico.html',
  styleUrl: './perfil-publico.scss'
})
export class PerfilPublico implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly artistaService = inject(ArtistaService);
  private readonly destroyRef = inject(DestroyRef);

  artista = signal<ArtistaDetalle | null>(null);
  cargando = signal(true);
  error = signal('');
  diagnostico = signal('Iniciando consulta...');

  reproduciendo = signal(false);
  progresoClip = signal(0);

  private audioContext: AudioContext | null = null;
  private osciladores: OscillatorNode[] = [];
  private temporizador: number | null = null;
  private inicioDemo = 0;
  private readonly duracionClip = 10;

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const slug = params.get('slug');

        this.cargando.set(true);
        this.error.set('');
        this.artista.set(null);
        this.diagnostico.set(`Consultando artista: ${slug}`);
        this.detenerReproduccion();

        if (!slug) {
          this.error.set('No se encontró el identificador del artista.');
          this.diagnostico.set('No se recibió el identificador del artista.');
          this.cargando.set(false);
          return EMPTY;
        }

        return this.artistaService.obtenerArtistaPorSlug(slug).pipe(
          timeout({ first: 10000 }),
          catchError(err => {
            console.error('Error al cargar el perfil:', err);
            this.error.set(
              err.error?.error || err.message || 'No se pudo cargar el perfil.'
            );
            this.diagnostico.set('La consulta terminó con un error.');
            this.cargando.set(false);
            return EMPTY;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: artista => {
        this.artista.set(artista);
        this.cargando.set(false);
        this.error.set('');
        this.diagnostico.set(
          `Datos recibidos correctamente: ${artista.nombre}`
        );
        this.progresoClip.set(0);
      }
    });
  }

  urlClip(): string | null {
    const ruta = this.artista()?.clipUrl;
    if (!ruta) return null;
    if (/^https?:\/\//i.test(ruta)) return ruta;
    return `http://localhost:8080${ruta.startsWith('/') ? '' : '/'}${ruta}`;
  }

  async reproducirClip(audio: HTMLAudioElement): Promise<void> {
    if (!this.artista()) return;

    if (this.reproduciendo()) {
      if (this.urlClip()) {
        audio.pause();
      } else {
        this.pausarDemo();
      }
      this.reproduciendo.set(false);
      return;
    }

    if (this.urlClip()) {
      await this.reproducirAudioReal(audio);
    } else {
      await this.reproducirDemo();
    }
  }

  private async reproducirAudioReal(audio: HTMLAudioElement): Promise<void> {
    const artista = this.artista();
    const inicio = Math.max(0, artista?.clipInicioSeg || 0);

    try {
      if (
        audio.currentTime < inicio ||
        audio.currentTime >= inicio + this.duracionClip
      ) {
        audio.currentTime = inicio;
        this.progresoClip.set(0);
      }

      await audio.play();
      this.reproduciendo.set(true);
    } catch (err) {
      console.error('No se pudo reproducir el clip del servidor:', err);
      this.error.set('No se pudo reproducir el audio del artista.');
      this.reproduciendo.set(false);
    }
  }

  private async reproducirDemo(): Promise<void> {
    try {
      const AudioContextClass = window.AudioContext;

      if (!this.audioContext) {
        this.audioContext = new AudioContextClass();
      }

      await this.audioContext.resume();

      this.inicioDemo = this.audioContext.currentTime;
      this.progresoClip.set(0);
      this.reproduciendo.set(true);

      const notas = [
        261.63, 329.63, 392.00, 329.63,
        293.66, 349.23, 440.00, 392.00,
        329.63, 392.00, 493.88, 392.00,
        349.23, 440.00, 523.25, 440.00,
        392.00, 493.88, 587.33, 493.88
      ];

      notas.forEach((frecuencia, indice) => {
        const tiempo = this.audioContext!.currentTime + indice * 0.5;
        const oscilador = this.audioContext!.createOscillator();
        const volumen = this.audioContext!.createGain();

        oscilador.type = 'sine';
        oscilador.frequency.value = frecuencia;

        volumen.gain.setValueAtTime(0, tiempo);
        volumen.gain.linearRampToValueAtTime(0.12, tiempo + 0.04);
        volumen.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.42);

        oscilador.connect(volumen);
        volumen.connect(this.audioContext!.destination);

        oscilador.start(tiempo);
        oscilador.stop(tiempo + 0.45);

        this.osciladores.push(oscilador);
      });

      this.temporizador = window.setInterval(() => {
        if (!this.audioContext || !this.reproduciendo()) return;

        const transcurrido =
          this.audioContext.currentTime - this.inicioDemo;

        this.progresoClip.set(
          Math.min((transcurrido / this.duracionClip) * 100, 100)
        );

        if (transcurrido >= this.duracionClip) {
          this.detenerReproduccion();
          this.progresoClip.set(100);
        }
      }, 50);

    } catch (err) {
      console.error('No se pudo iniciar la melodía de ejemplo:', err);
      this.error.set('No se pudo iniciar la melodía de ejemplo.');
      this.reproduciendo.set(false);
    }
  }

  private pausarDemo(): void {
    this.detenerTemporizador();

    this.osciladores.forEach(oscilador => {
      try { oscilador.stop(); } catch { }
    });

    this.osciladores = [];
  }

  actualizarProgreso(audio: HTMLAudioElement): void {
    const artista = this.artista();
    if (!artista || !this.urlClip()) return;

    const inicio = Math.max(0, artista.clipInicioSeg || 0);
    const transcurrido = Math.max(0, audio.currentTime - inicio);

    this.progresoClip.set(
      Math.min((transcurrido / this.duracionClip) * 100, 100)
    );

    if (transcurrido >= this.duracionClip) {
      audio.pause();
      this.reproduciendo.set(false);
      this.progresoClip.set(100);
    }
  }

  finalizarClip(): void {
    this.reproduciendo.set(false);
    this.progresoClip.set(100);
  }

  private detenerTemporizador(): void {
    if (this.temporizador !== null) {
      window.clearInterval(this.temporizador);
      this.temporizador = null;
    }
  }

  private detenerReproduccion(): void {
    this.detenerTemporizador();

    this.osciladores.forEach(oscilador => {
      try { oscilador.stop(); } catch { }
    });

    this.osciladores = [];
    this.reproduciendo.set(false);
    this.progresoClip.set(0);
  }

  porcentajeFirmas(): number {
    const artista = this.artista();
    if (!artista?.meta) return 0;
    return Math.min((artista.firmas / artista.meta) * 100, 100);
  }

  ngOnDestroy(): void {
    this.detenerReproduccion();
    this.audioContext?.close();
  }
}
