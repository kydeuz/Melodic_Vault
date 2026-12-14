import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Album } from '../models/artista.model';

export interface AlbumRequest {
  artistaId: number;
  titulo: string;
  anio: number;
}

@Injectable({
  providedIn: 'root'
})
export class AlbumService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/albumes';

  crearAlbum(datos: AlbumRequest): Observable<Album> {
    return this.http.post<Album>(this.apiUrl, datos);
  }

  actualizarAlbum(id: number, datos: AlbumRequest): Observable<Album> {
    return this.http.put<Album>(`${this.apiUrl}/${id}`, datos);
  }

  eliminarAlbum(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
