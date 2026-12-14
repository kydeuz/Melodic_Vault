import { Injectable, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';

import { ArtistaDetalle } from '../models/artista.model';
import {
  ArtistaService,
  CrearArtistaRequest,
  ActualizarArtistaRequest
} from '../services/artista.service';
import { AuthService } from '../services/auth';

@Injectable({
  providedIn: 'root'
})
export class ArtistaStore {
  private readonly artistaService = inject(ArtistaService);
  private readonly authService = inject(AuthService);

  private solicitudActual = 0;

  private readonly perfilActual = signal<ArtistaDetalle | null>(null);
  private readonly cargandoActual = signal(false);
  private readonly errorActual = signal('');

  readonly perfil = this.perfilActual.asReadonly();
  readonly cargando = this.cargandoActual.asReadonly();
  readonly error = this.errorActual.asReadonly();

  crearPerfil(datos: CrearArtistaRequest): Observable<ArtistaDetalle> {
    const solicitud = ++this.solicitudActual;
    this.cargandoActual.set(true);
    this.errorActual.set('');

    return this.artistaService.crearArtista(datos).pipe(
      tap(artista => {
        if (solicitud === this.solicitudActual) {
          this.perfilActual.set(artista);
          this.authService.actualizarArtistaId(artista.id);
        }
      }),
      catchError((error: unknown) => {
        if (solicitud === this.solicitudActual) {
          this.establecerError(error, 'No se pudo crear el perfil de artista.');
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (solicitud === this.solicitudActual) {
          this.cargandoActual.set(false);
        }
      })
    );
  }

  cargarPerfil(id: number): Observable<ArtistaDetalle> {
    const solicitud = ++this.solicitudActual;
    this.cargandoActual.set(true);
    this.errorActual.set('');

    return this.artistaService.obtenerArtistaPorId(id).pipe(
      tap(artista => {
        if (solicitud === this.solicitudActual) {
          this.perfilActual.set(artista);
        }
      }),
      catchError((error: unknown) => {
        if (solicitud === this.solicitudActual) {
          this.establecerError(error, 'No se pudo cargar tu perfil de artista.');
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (solicitud === this.solicitudActual) {
          this.cargandoActual.set(false);
        }
      })
    );
  }

  guardarCambios(
    id: number,
    datos: ActualizarArtistaRequest
  ): Observable<ArtistaDetalle> {
    const solicitud = ++this.solicitudActual;
    this.cargandoActual.set(true);
    this.errorActual.set('');

    return this.artistaService.actualizarArtista(id, datos).pipe(
      tap(artista => {
        if (solicitud === this.solicitudActual) {
          this.perfilActual.set(artista);
        }
      }),
      catchError((error: unknown) => {
        if (solicitud === this.solicitudActual) {
          this.establecerError(error, 'No se pudieron guardar los cambios.');
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (solicitud === this.solicitudActual) {
          this.cargandoActual.set(false);
        }
      })
    );
  }

  limpiarError(): void {
    this.errorActual.set('');
  }

  limpiarPerfil(): void {
    ++this.solicitudActual;
    this.perfilActual.set(null);
    this.cargandoActual.set(false);
    this.errorActual.set('');
  }

  private establecerError(error: unknown, mensajePredeterminado: string): void {
    if (error instanceof HttpErrorResponse) {
      const mensaje = error.error?.message || error.error?.mensaje;

      this.errorActual.set(
        typeof mensaje === 'string' ? mensaje : mensajePredeterminado
      );
    } else {
      this.errorActual.set('Ocurrió un error inesperado.');
    }
  }
}