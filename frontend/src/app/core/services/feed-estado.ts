import { Injectable } from '@angular/core';
import { Artista } from '../models/artista.model';

@Injectable({ providedIn: 'root' })
export class FeedEstado {
  artistas: Artista[] = [];
  pagina = 0;
  totalPaginas = 0;
  ultimoId: number | null = null;
  sonidoActivado = false;

  reiniciar(): void {
    this.artistas = [];
    this.pagina = 0;
    this.totalPaginas = 0;
    this.ultimoId = null;
  }
}
