export interface CiudadFirma {
  ciudad: string;
  firmas: number;
}

export interface Sala {
  id: number;
  tipo: 'GIRA' | 'LIVE';
  titulo: string;
  lugar: string | null;
  fecha: string;
}

export interface Cancion {
  id: number;
  titulo: string;
  numeroPista: number;
}

export interface Album {
  id: number;
  titulo: string;
  anio: number;
  canciones: Cancion[];
}

export interface Artista {
  id: number;
  slug: string;
  nombre: string;
  generoId: number;
  genero: string;
  firmas: number;
  meta: number;
  canalHabilitado: boolean;
  miNumero: number | null;
  clipUrl: string | null;
  clipTitulo: string | null;
  clipInicioSeg: number;
  proximaSala: Sala | null;
  ciudades: CiudadFirma[];
}

export interface ArtistaDetalle extends Artista {
  spotifyUrl: string | null;
  youtubeUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  version: number;
  salas: Sala[];
  albumes: Album[];
}

export interface Pagina<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
