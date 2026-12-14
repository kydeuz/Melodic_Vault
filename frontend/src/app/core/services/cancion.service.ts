import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Cancion } from '../models/artista.model';

export interface CancionRequest {
  albumId: number;
  titulo: string;
  numeroPista: number;
}

@Injectable({
  providedIn: 'root'
})
export class CancionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/canciones';

  crearCancion(datos: CancionRequest): Observable<Cancion> {
    return this.http.post<Cancion>(this.apiUrl, datos);
  }

  actualizarCancion(id: number, datos: CancionRequest): Observable<Cancion> {
    return this.http.put<Cancion>(`${this.apiUrl}/${id}`, datos);
  }

  eliminarCancion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
