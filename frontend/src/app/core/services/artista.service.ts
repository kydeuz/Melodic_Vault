import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Artista, ArtistaDetalle, Pagina } from '../models/artista.model';

export interface FirmaResponse {
  artistaId: number;
  numero: number;
  total: number;
  meta: number;
  canalHabilitado: boolean;
  restantesHoy: number;
}

@Injectable({
  providedIn: 'root'
})
export class ArtistaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/artistas';

  obtenerArtistas(page: number, size: number = 10): Observable<Pagina<Artista>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<Pagina<Artista>>(this.apiUrl, { params });
  }

  firmar(idArtista: number): Observable<FirmaResponse> {
    return this.http.post<FirmaResponse>(`${this.apiUrl}/${idArtista}/firmar`, {});
  }

  obtenerArtistaPorSlug(slug: string): Observable<ArtistaDetalle> {
    return this.http.get<ArtistaDetalle>(`${this.apiUrl}/${slug}`);
  }
}
