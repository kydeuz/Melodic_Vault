import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Sala } from '../models/artista.model';

export interface SalaRequest {
  artistaId: number;
  tipo: 'GIRA' | 'LIVE';
  titulo: string;
  fecha: string;
  lugar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SalaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/salas';

  crearSala(datos: SalaRequest): Observable<Sala> {
    return this.http.post<Sala>(this.apiUrl, datos);
  }

  eliminarSala(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
