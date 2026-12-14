import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const esRutaAutenticacion =
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/registro');

  const token = auth.obtenerToken();

  // Agregar el JWT a las peticiones que no sean de autenticación.
  const request = token && !esRutaAutenticacion
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !esRutaAutenticacion
      ) {
        // La sesión dejó de ser válida.
        auth.cerrarSesion();

        // Regresar al usuario a Mi perfil.
        void router.navigate(['/mi-perfil']);
      }

      return throwError(() => error);
    })
  );
};
