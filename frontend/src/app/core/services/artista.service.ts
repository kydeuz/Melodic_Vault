import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Artista,
  ArtistaDetalle,
  Pagina
} from '../models/artista.model';

export interface FirmaResponse {
  artistaId: number;
  numero: number;
  total: number;
  meta: number;
  canalHabilitado: boolean;
  restantesHoy: number;
}
export interface FirmaMedallaResponse {
  artistaId: number;
  slug: string;
  artistaNombre: string;
  numero: number;
  fecha: string;
}

export interface CrearArtistaRequest {
  slug: string;
  nombre: string;
  generoId: number;
  spotifyUrl?: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
}

export interface ActualizarArtistaRequest {
  nombre: string;
  generoId: number;
  spotifyUrl?: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  clipInicioSeg: number;
  version: number;
}

export interface ClipResponse {
  clipUrl: string;
  clipTitulo: string;
  clipInicioSeg: number;
}

@Injectable({
  providedIn: 'root'
})
export class ArtistaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/artistas';

  obtenerArtistas(
    page: number,
    size: number = 10
  ): Observable<Pagina<Artista>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<Pagina<Artista>>(this.apiUrl, { params });
  }

  obtenerArtistaPorSlug(slug: string): Observable<ArtistaDetalle> {
    return this.http.get<ArtistaDetalle>(`${this.apiUrl}/${slug}`);
  }

  obtenerArtistaPorId(id: number): Observable<ArtistaDetalle> {
    return this.http.get<ArtistaDetalle>(`${this.apiUrl}/${id}`);
  }

  crearArtista(datos: CrearArtistaRequest): Observable<ArtistaDetalle> {
    return this.http.post<ArtistaDetalle>(this.apiUrl, datos);
  }

  actualizarArtista(
    id: number,
    datos: ActualizarArtistaRequest
  ): Observable<ArtistaDetalle> {
    return this.http.put<ArtistaDetalle>(`${this.apiUrl}/${id}`, datos);
  }

  eliminarArtista(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  subirClip(id: number, archivo: File): Observable<ClipResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    return this.http.post<ClipResponse>(
      `${this.apiUrl}/${id}/clip`,
      formulario
    );
  }

  firmar(idArtista: number): Observable<FirmaResponse> {
    return this.http.post<FirmaResponse>(
      `${this.apiUrl}/${idArtista}/firmar`,
      {}
    );
  }

  obtenerMisMedallas(): Observable<FirmaMedallaResponse[]> {
    return this.http.get<FirmaMedallaResponse[]>(
      'http://localhost:8080/api/firmas/mias'
    );
  }}


