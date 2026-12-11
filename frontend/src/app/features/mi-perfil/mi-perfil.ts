import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ArtistaService } from '../../core/services/artista.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-mi-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss'
})
export class MiPerfil {
  modo: 'login' | 'registro' = 'login';

  email = '';
  password = '';
  mostrarPassword = false;
  ciudad = '';

  ciudades = [
    'Lima',
    'Callao',
    'Arequipa',
    'Trujillo',
    'Cusco',
    'Piura',
    'Chiclayo'
  ];

  cargando = false;
  error = '';
  mensaje = '';

    constructor(
      public auth: AuthService,
      private router: Router,
      private artistaService: ArtistaService,
      private cdr: ChangeDetectorRef
    ) {}

  alternarPassword(): void {
    this.mostrarPassword = !this.mostrarPassword;
  }

  cambiarModo(modo: 'login' | 'registro'): void {
    this.modo = modo;
    this.error = '';
    this.mensaje = '';
  }

  ingresar(): void {
    this.error = '';
    this.mensaje = '';

    if (!this.email.trim() || !this.password) {
      this.error = 'Completa tu correo y contraseña.';
      return;
    }

    this.cargando = true;

    this.auth.login({
      email: this.email.trim(),
      password: this.password
    }).pipe(
      finalize(() => { this.cargando = false; this.cdr.markForCheck(); })
    ).subscribe({
      next: () => {
        this.mensaje = '¡Bienvenido a Melodic Vault!';
        this.procesarFirmaPendiente();
      },
      error: (err) => {
        this.error = err.error?.error ||
          'No se pudo iniciar sesión. Verifica tus datos.';
      }
    });
  }

  registrar(): void {
    this.error = '';
    this.mensaje = '';

    if (!this.email.trim() || !this.password || !this.ciudad) {
      this.error = 'Completa todos los campos.';
      return;
    }

    if (this.password.length < 6 || this.password.length > 72) {
      this.error = 'La contraseña debe tener entre 6 y 72 caracteres.';
      return;
    }

    this.cargando = true;

    const datos = {
      email: this.email.trim(),
      password: this.password,
      ciudad: this.ciudad
    };

    this.auth.registrar(datos).pipe(
      switchMap(() => this.auth.login({
        email: datos.email,
        password: datos.password
      })),
      finalize(() => { this.cargando = false; this.cdr.markForCheck(); })
    ).subscribe({
      next: () => {
        this.mensaje = '¡Tu cuenta fue creada correctamente!';
        this.procesarFirmaPendiente();
      },
      error: (err) => {
        const campos = err.error?.campos;
        this.error = (campos && Object.values(campos)[0]) ||
          err.error?.error ||
          'No se pudo completar el registro.';
      }
    });
  }

  private procesarFirmaPendiente(): void {
    const clave = 'melodic_vault_firma_pendiente';
    const idGuardado = localStorage.getItem(clave);

    if (!idGuardado) return;

    const artistaId = Number(idGuardado);

    if (!Number.isInteger(artistaId) || artistaId <= 0) {
      localStorage.removeItem(clave);
      this.error = 'La firma pendiente no es válida.';
      return;
    }

    this.cargando = true;
    this.error = '';

    this.artistaService.firmar(artistaId).pipe(
      finalize(() => { this.cargando = false; this.cdr.markForCheck(); })
    ).subscribe({
      next: respuesta => {
        localStorage.removeItem(clave);
        this.mensaje = `¡Ya eres el firmante #${respuesta.numero}!`;
        this.router.navigate(['/']);
      },
      error: err => {
        this.error = err.error?.error ||
          'No se pudo completar la firma. Puedes intentarlo desde Descubrir.';
      }
    });
  }

  cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.email = '';
    this.password = '';
    this.ciudad = '';
    this.mensaje = '';
    this.error = '';
    this.modo = 'login';
  }
}

