import { Injectable } from '@angular/core';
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

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenKey = 'melodic_vault_token';
  private readonly usuarioKey = 'melodic_vault_usuario';

  constructor(private http: HttpClient) {}

  registrar(datos: RegistroRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/registro`, datos);
  }

  login(datos: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/login`, datos).pipe(
      tap(respuesta => {
        localStorage.setItem(this.tokenKey, respuesta.token);
        localStorage.setItem(
          this.usuarioKey,
          JSON.stringify({
            email: respuesta.email,
            rol: respuesta.rol,
            ciudad: respuesta.ciudad,
            artistaId: respuesta.artistaId
          })
        );
      })
    );
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  obtenerUsuario(): LoginResponse | null {
    const usuario = localStorage.getItem(this.usuarioKey);
    return usuario ? JSON.parse(usuario) : null;
  }

  estaAutenticado(): boolean {
    return !!this.obtenerToken();
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.usuarioKey);
  }
}
