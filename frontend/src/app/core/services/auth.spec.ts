import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AuthService } from './auth';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start without an authenticated session', () => {
    expect(service.autenticado()).toBe(false);
    expect(service.usuario()).toBeNull();
    expect(service.esFan()).toBe(false);
    expect(service.tienePerfilArtista()).toBe(false);
    expect(service.esAdmin()).toBe(false);
  });

  it('should identify a FAN after login', () => {
    service.login({
      email: 'fan@test.com',
      password: '123456'
    }).subscribe();

    const request = httpMock.expectOne(
      'http://localhost:8080/api/auth/login'
    );

    request.flush({
      token: 'token-prueba',
      email: 'fan@test.com',
      rol: 'FAN',
      ciudad: 'Lima',
      artistaId: null
    });

    expect(service.autenticado()).toBe(true);
    expect(service.esFan()).toBe(true);
    expect(service.tienePerfilArtista()).toBe(false);
  });

  it('should identify a FAN with an artist profile', () => {
    service.login({
      email: 'artista@test.com',
      password: '123456'
    }).subscribe();

    const request = httpMock.expectOne(
      'http://localhost:8080/api/auth/login'
    );

    request.flush({
      token: 'token-prueba',
      email: 'artista@test.com',
      rol: 'FAN',
      ciudad: 'Lima',
      artistaId: 15
    });

    expect(service.esFan()).toBe(false);
    expect(service.tienePerfilArtista()).toBe(true);
    expect(service.usuario()?.rol).toBe('FAN');
  });

  it('should update artist ID without changing the role', () => {
    service.login({
      email: 'fan@test.com',
      password: '123456'
    }).subscribe();

    const request = httpMock.expectOne(
      'http://localhost:8080/api/auth/login'
    );

    request.flush({
      token: 'token-prueba',
      email: 'fan@test.com',
      rol: 'FAN',
      ciudad: 'Lima',
      artistaId: null
    });

    service.actualizarArtistaId(15);

    expect(service.usuario()?.artistaId).toBe(15);
    expect(service.usuario()?.rol).toBe('FAN');
    expect(service.tienePerfilArtista()).toBe(true);
  });

  it('should close the session', () => {
    service.login({
      email: 'fan@test.com',
      password: '123456'
    }).subscribe();

    const request = httpMock.expectOne(
      'http://localhost:8080/api/auth/login'
    );

    request.flush({
      token: 'token-prueba',
      email: 'fan@test.com',
      rol: 'FAN',
      ciudad: 'Lima',
      artistaId: null
    });

    service.cerrarSesion();

    expect(service.autenticado()).toBe(false);
    expect(service.usuario()).toBeNull();
  });
});

