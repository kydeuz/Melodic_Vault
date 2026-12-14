import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

const API_URL = 'http://localhost:8080/api/auth';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  email: string;
  rol: string;
  ciudad: string | null;
  artistaId: number | null;
}

export interface RegistroRequest {
  email: string;
  password: string;
  ciudad: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'melodic_vault_token';
  private readonly usuarioKey = 'melodic_vault_usuario';

  private readonly tokenActual = signal<string | null>(
    localStorage.getItem(this.tokenKey)
  );

  private readonly usuarioActual = signal<LoginResponse | null>(
    this.leerUsuarioGuardado()
  );

  // Signals públicos de solo lectura
  readonly token = this.tokenActual.asReadonly();
  readonly usuario = this.usuarioActual.asReadonly();

  // Estados derivados
  readonly autenticado = computed(() => !!this.token());

  readonly esFan = computed(() =>
    this.usuario()?.rol === 'FAN' &&
    this.usuario()?.artistaId === null
  );

  readonly tienePerfilArtista = computed(() =>
    this.usuario()?.artistaId != null
  );

  readonly esAdmin = computed(() =>
    this.usuario()?.rol === 'ADMIN'
  );

  constructor(private http: HttpClient) {}

  private leerUsuarioGuardado(): LoginResponse | null {
    const usuario = localStorage.getItem(this.usuarioKey);

    if (!usuario) return null;

    try {
      return JSON.parse(usuario) as LoginResponse;
    } catch {
      localStorage.removeItem(this.usuarioKey);
      return null;
    }
  }

  private guardarUsuario(usuario: LoginResponse): void {
    localStorage.setItem(
      this.usuarioKey,
      JSON.stringify(usuario)
    );

    this.usuarioActual.set(usuario);
  }

  registrar(datos: RegistroRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/registro`, datos);
  }

  login(datos: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${API_URL}/login`,
      datos
    ).pipe(
      tap(respuesta => {
        localStorage.setItem(this.tokenKey, respuesta.token);

        this.tokenActual.set(respuesta.token);
        this.guardarUsuario(respuesta);
      })
    );
  }

  actualizarArtistaId(artistaId: number | null): void {
    const usuario = this.usuarioActual();

    if (!usuario) return;

    this.guardarUsuario({
      ...usuario,
      artistaId
    });
  }

  obtenerToken(): string | null {
    return this.token();
  }

  obtenerUsuario(): LoginResponse | null {
    return this.usuario();
  }

  estaAutenticado(): boolean {
    return this.autenticado();
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.usuarioKey);

    this.tokenActual.set(null);
    this.usuarioActual.set(null);
  }
}
