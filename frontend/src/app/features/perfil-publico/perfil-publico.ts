import {
  Component, DestroyRef, OnInit, OnDestroy,
  ChangeDetectorRef, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap, timeout } from 'rxjs';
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
  private readonly cdr = inject(ChangeDetectorRef);

  artista: ArtistaDetalle | null = null;
  cargando = true;
  error = '';
  diagnostico = 'Iniciando consulta...';

  reproduciendo = false;
  progresoClip = 0;

  private audioContext: AudioContext | null = null;
  private osciladores: OscillatorNode[] = [];
  private temporizador: number | null = null;
  private inicioDemo = 0;
  private readonly duracionClip = 10;

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const slug = params.get('slug');
        this.cargando = true;
        this.error = '';
        this.artista = null;
        this.diagnostico = `Consultando artista: ${slug}`;
        this.detenerReproduccion();
        this.cdr.detectChanges();

        if (!slug) {
          throw new Error('No se encontró el identificador del artista.');
        }

        return this.artistaService.obtenerArtistaPorSlug(slug).pipe(
          timeout({ first: 10000 })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: artista => {
        this.artista = artista;
        this.cargando = false;
        this.error = '';
        this.diagnostico = `Datos recibidos correctamente: ${artista.nombre}`;
        this.progresoClip = 0;
        this.cdr.detectChanges();
      },
      error: err => {
        console.error('Error al cargar el perfil:', err);
        this.error = err.error?.error || err.message || 'No se pudo cargar el perfil.';
        this.diagnostico = 'La consulta terminó con un error.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  urlClip(): string | null {
    const ruta = this.artista?.clipUrl;
    if (!ruta) return null;

    if (/^https?:\/\//i.test(ruta)) return ruta;

    return `http://localhost:8080${ruta.startsWith('/') ? '' : '/'}${ruta}`;
  }

  async reproducirClip(audio: HTMLAudioElement): Promise<void> {
    if (!this.artista) return;

    if (this.reproduciendo) {
      if (this.urlClip()) {
        audio.pause();
      } else {
        this.pausarDemo();
      }

      this.reproduciendo = false;
      this.cdr.detectChanges();
      return;
    }

    if (this.urlClip()) {
      await this.reproducirAudioReal(audio);
    } else {
      await this.reproducirDemo();
    }
  }

  private async reproducirAudioReal(audio: HTMLAudioElement): Promise<void> {
    const inicio = Math.max(0, this.artista?.clipInicioSeg || 0);

    try {
      if (audio.currentTime < inicio || audio.currentTime >= inicio + this.duracionClip) {
        audio.currentTime = inicio;
        this.progresoClip = 0;
      }

      await audio.play();
      this.reproduciendo = true;
      this.cdr.detectChanges();
    } catch (err) {
      console.error('No se pudo reproducir el clip del servidor:', err);
      this.error = 'No se pudo reproducir el audio del artista.';
      this.reproduciendo = false;
      this.cdr.detectChanges();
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
      this.progresoClip = 0;
      this.reproduciendo = true;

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
        if (!this.audioContext || !this.reproduciendo) return;

        const transcurrido = this.audioContext.currentTime - this.inicioDemo;
        this.progresoClip = Math.min(
          (transcurrido / this.duracionClip) * 100,
          100
        );

        if (transcurrido >= this.duracionClip) {
          this.detenerReproduccion();
          this.progresoClip = 100;
        }

        this.cdr.detectChanges();
      }, 50);

      this.cdr.detectChanges();
    } catch (err) {
      console.error('No se pudo iniciar la melodía de ejemplo:', err);
      this.error = 'No se pudo iniciar la melodía de ejemplo.';
      this.reproduciendo = false;
      this.cdr.detectChanges();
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
    if (!this.artista || !this.urlClip()) return;

    const inicio = Math.max(0, this.artista.clipInicioSeg || 0);
    const transcurrido = Math.max(0, audio.currentTime - inicio);

    this.progresoClip = Math.min(
      (transcurrido / this.duracionClip) * 100,
      100
    );

    if (transcurrido >= this.duracionClip) {
      audio.pause();
      this.reproduciendo = false;
      this.progresoClip = 100;
    }

    this.cdr.detectChanges();
  }

  finalizarClip(): void {
    this.reproduciendo = false;
    this.progresoClip = 100;
    this.cdr.detectChanges();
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

    this.reproduciendo = false;
    this.progresoClip = 0;
  }

  porcentajeFirmas(): number {
    if (!this.artista?.meta) return 0;
    return Math.min((this.artista.firmas / this.artista.meta) * 100, 100);
  }

  ngOnDestroy(): void {
    this.detenerReproduccion();
    this.audioContext?.close();
  }
}
