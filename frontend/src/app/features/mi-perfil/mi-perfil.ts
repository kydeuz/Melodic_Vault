import { Component, computed, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';

import { AuthService } from '../../core/services/auth';
import { ArtistaService, CrearArtistaRequest, ActualizarArtistaRequest, FirmaMedallaResponse } from '../../core/services/artista.service';
import { GeneroService } from '../../core/services/genero.service';
import { Genero } from '../../core/models/genero.model';
import { ArtistaStore } from '../../core/stores/artista.store';
import { AlbumService, AlbumRequest } from '../../core/services/album.service';
import { CancionService, CancionRequest } from '../../core/services/cancion.service';
import { SalaService, SalaRequest } from '../../core/services/sala.service';

@Component({
  selector: 'app-mi-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss'
})
export class MiPerfil implements OnInit {
    medallas = signal<FirmaMedallaResponse[]>([]);
  cargandoMedallas = signal(false);
  errorMedallas = signal('');
modo = signal<'login' | 'registro'>('login');

  email = signal('');
  password = signal('');
  mostrarPassword = signal(false);
  ciudad = signal('');

  ciudades = [
    'Lima',
    'Callao',
    'Arequipa',
    'Trujillo',
    'Cusco',
    'Piura',
    'Chiclayo'
  ];

  cargando = signal(false);
  error = signal('');
  mensaje = signal('');
  eliminandoPerfil = signal(false);
  modalEliminarPerfil = signal(false);
  idPerfilAEliminar = signal<number | null>(null);
  errorEliminarPerfil = signal('');
  mensajeEliminarPerfil = signal('');

  // Estado del modal de creaciÃ³n de artista
  modalCrearArtista = signal(false);
  nombreArtistico = signal('');
  generoSeleccionado = signal<number | null>(null);

  generos = signal<Genero[]>([]);

  // Estado y campos para editar el perfil de artista
  modoEdicionArtista = signal(false);
  nombreEdicion = signal('');
  generoEdicion = signal<number | null>(null);
  spotifyEdicion = signal('');
  youtubeEdicion = signal('');
  instagramEdicion = signal('');
  tiktokEdicion = signal('');
  cargandoGeneros = signal(false);
  errorGeneros = signal('');

  // Estado de gestiÃ³n de discografÃ­a
  mostrarFormularioAlbum = signal(false);
  albumEnEdicion = signal<number | null>(null);
  tituloAlbum = signal('');
  anioAlbum = signal<number | null>(null);

  mostrarFormularioCancion = signal(false);
  cancionEnEdicion = signal<number | null>(null);
  albumSeleccionado = signal<number | null>(null);
  tituloCancion = signal('');
  numeroPista = signal<number | null>(null);

  cargandoDiscografia = signal(false);
  errorDiscografia = signal('');
  mensajeDiscografia = signal('');

  // Estado de subida del clip musical
  archivoClip = signal<File | null>(null);
  cargandoClip = signal(false);
  errorClip = signal('');
  mensajeClip = signal('');
  guardandoInicioClip = signal(false);

  // GestiÃ³n de fechas y eventos
  mostrarFormularioSala = signal(false);
  tipoSala = signal<'GIRA' | 'LIVE'>('GIRA');
  tituloSala = signal('');
  lugarSala = signal('');
  fechaSala = signal('');
  cargandoSalas = signal(false);
  errorSala = signal('');
  mensajeSala = signal('');

  // Enlace generado automÃ¡ticamente a partir del nombre artÃ­stico
  slugPreview = computed(() => this.generarSlug(this.nombreArtistico()));

  constructor(
    public auth: AuthService,
    private router: Router,
    private artistaService: ArtistaService,
    private generoService: GeneroService,
    public artistaStore: ArtistaStore,
    private albumService: AlbumService,
    private cancionService: CancionService,
    private salaService: SalaService
  ) {}

  ngOnInit(): void {
    this.cargarPerfilAutenticado();
    this.cargarMisMedallas();
  }

  private cargarPerfilAutenticado(): void {
    const artistaId = this.auth.obtenerUsuario()?.artistaId;

    if (artistaId === null || artistaId === undefined) {
      this.artistaStore.limpiarPerfil();
      return;
    }

    this.artistaStore.cargarPerfil(artistaId).subscribe({
      error: () => {
        // El error se conserva en ArtistaStore.
      }
    });
  }
  firmasRestantes(meta: number | null, firmas: number | null): number {
    return Math.max(0, (meta ?? 0) - (firmas ?? 0));
  }
  alternarPassword(): void {
    this.mostrarPassword.update(valor => !valor);
  }

  cambiarModo(modo: 'login' | 'registro'): void {
    this.modo.set(modo);
    this.error.set('');
    this.mensaje.set('');
  }

  ingresar(): void {
    this.error.set('');
    this.mensaje.set('');

    if (!this.email().trim() || !this.password()) {
      this.error.set('Completa tu correo y contraseÃ±a.');
      return;
    }

    this.cargando.set(true);

    this.auth.login({
      email: this.email().trim(),
      password: this.password()
    }).pipe(
      finalize(() => this.cargando.set(false))
    ).subscribe({
      next: () => {
        this.mensaje.set('Â¡Bienvenido a Melodic Vault!');
        this.cargarPerfilAutenticado();
    this.cargarMisMedallas();
        this.procesarFirmaPendiente();
      },
      error: (err) => {
        this.error.set(err.error?.error ||
          'No se pudo iniciar sesiÃ³n. Verifica tus datos.');
      }
    });
  }

  registrar(): void {
    this.error.set('');
    this.mensaje.set('');

    if (!this.email().trim() || !this.password() || !this.ciudad()) {
      this.error.set('Completa todos los campos.');
      return;
    }

    if (this.password().length < 6 || this.password().length > 72) {
      this.error.set('La contraseÃ±a debe tener entre 6 y 72 caracteres.');
      return;
    }

    this.cargando.set(true);

    const datos = {
      email: this.email().trim(),
      password: this.password(),
      ciudad: this.ciudad()
    };

    this.auth.registrar(datos).pipe(
      switchMap(() => this.auth.login({
        email: datos.email,
        password: datos.password
      })),
      finalize(() => this.cargando.set(false))
    ).subscribe({
      next: () => {
        this.mensaje.set('Â¡Tu cuenta fue creada correctamente!');
        this.cargarPerfilAutenticado();
    this.cargarMisMedallas();
        this.procesarFirmaPendiente();
      },
      error: (err) => {
        this.error.set(err.error?.error ||
          'No se pudo completar el registro. Comprueba si la cuenta ya existe.');
      }
    });
  }

  abrirModalCrearArtista(): void {
    this.modalCrearArtista.set(true);
    this.nombreArtistico.set('');
    this.generoSeleccionado.set(null);
    this.errorGeneros.set('');
    this.artistaStore.limpiarError();

    if (this.generos().length > 0) return;

    this.cargandoGeneros.set(true);

    this.generoService.obtenerGeneros().pipe(
      finalize(() => this.cargandoGeneros.set(false))
    ).subscribe({
      next: generos => this.generos.set(generos),
      error: () => {
        this.errorGeneros.set('No se pudieron cargar los gÃ©neros musicales.');
      }
    });
  }

  cerrarModalCrearArtista(): void {
    if (this.artistaStore.cargando()) return;

    this.modalCrearArtista.set(false);
    this.artistaStore.limpiarError();
  }

  abrirEdicionArtista(): void {
    const artista = this.artistaStore.perfil();

    if (!artista) return;

    this.nombreEdicion.set(artista.nombre);
    this.generoEdicion.set(artista.generoId);
    this.spotifyEdicion.set(artista.spotifyUrl ?? '');
    this.youtubeEdicion.set(artista.youtubeUrl ?? '');
    this.instagramEdicion.set(artista.instagramUrl ?? '');
    this.tiktokEdicion.set(artista.tiktokUrl ?? '');

    this.artistaStore.limpiarError();
    this.modoEdicionArtista.set(true);

    if (this.generos().length > 0) return;

    this.cargandoGeneros.set(true);

    this.generoService.obtenerGeneros().pipe(
      finalize(() => this.cargandoGeneros.set(false))
    ).subscribe({
      next: generos => this.generos.set(generos),
      error: () => {
        this.errorGeneros.set('No se pudieron cargar los gÃ©neros musicales.');
      }
    });
  }

  cancelarEdicionArtista(): void {
    if (this.artistaStore.cargando()) return;

    this.modoEdicionArtista.set(false);
    this.artistaStore.limpiarError();
    this.errorGeneros.set('');
  }

  guardarEdicionArtista(): void {
    const artista = this.artistaStore.perfil();
    const nombre = this.nombreEdicion().trim();
    const generoId = this.generoEdicion();

    if (!artista || !nombre || nombre.length > 80 || generoId === null) {
      return;
    }

    const datos: ActualizarArtistaRequest = {
      nombre,
      generoId,
      clipInicioSeg: artista.clipInicioSeg,
      version: artista.version,
      spotifyUrl: this.spotifyEdicion().trim() || undefined,
      youtubeUrl: this.youtubeEdicion().trim() || undefined,
      instagramUrl: this.instagramEdicion().trim() || undefined,
      tiktokUrl: this.tiktokEdicion().trim() || undefined
    };

    this.artistaStore.guardarCambios(artista.id, datos).subscribe({
      next: () => {
        this.modoEdicionArtista.set(false);
        this.mensaje.set('Los datos de tu perfil fueron actualizados.');
      },
      error: () => {
        // El error se conserva en ArtistaStore.
      }
    });
  }

  urlClip(): string | null {
    const ruta = this.artistaStore.perfil()?.clipUrl;

    if (!ruta) return null;
    if (/^https?:\/\//i.test(ruta)) return ruta;

    return `http://localhost:8080${ruta.startsWith('/') ? '' : '/'}${ruta}`;
  }

  guardarInicioClip(segundos: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista || this.guardandoInicioClip()) return;

    const inicio = Math.floor(segundos);

    if (!Number.isFinite(inicio) || inicio < 0) return;

    this.guardandoInicioClip.set(true);
    this.errorClip.set('');
    this.mensajeClip.set('');

    const datos: ActualizarArtistaRequest = {
      nombre: artista.nombre,
      generoId: artista.generoId,
      clipInicioSeg: inicio,
      version: artista.version,
      spotifyUrl: artista.spotifyUrl ?? undefined,
      youtubeUrl: artista.youtubeUrl ?? undefined,
      instagramUrl: artista.instagramUrl ?? undefined,
      tiktokUrl: artista.tiktokUrl ?? undefined
    };

    this.artistaStore.guardarCambios(artista.id, datos).pipe(
      finalize(() => this.guardandoInicioClip.set(false))
    ).subscribe({
      next: () => {
        this.mensajeClip.set(`Punto de inicio guardado: ${inicio} segundos.`);
      },
      error: () => {
        this.errorClip.set('No se pudo guardar el punto de inicio.');
      }
    });
  }
  seleccionarClip(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;

    this.errorClip.set('');
    this.mensajeClip.set('');
    this.archivoClip.set(null);

    if (!archivo) return;

    const extension = archivo.name.split('.').pop()?.toLowerCase();
    const formatosPermitidos = ['mp3', 'm4a', 'wav'];

    if (!extension || !formatosPermitidos.includes(extension)) {
      this.errorClip.set('Selecciona un archivo MP3, M4A o WAV.');
      input.value = '';
      return;
    }

    const tamanoMaximo = 15 * 1024 * 1024;

    if (archivo.size > tamanoMaximo) {
      this.errorClip.set('El archivo no debe superar los 15 MB.');
      input.value = '';
      return;
    }

    this.archivoClip.set(archivo);
  }

  subirClip(): void {
    const artista = this.artistaStore.perfil();
    const archivo = this.archivoClip();

    if (!artista || !archivo || this.cargandoClip()) return;

    this.cargandoClip.set(true);
    this.errorClip.set('');
    this.mensajeClip.set('');

    this.artistaService.subirClip(artista.id, archivo).pipe(
      finalize(() => this.cargandoClip.set(false))
    ).subscribe({
      next: () => {
        this.archivoClip.set(null);
        this.mensajeClip.set('Â¡Tu clip musical se subiÃ³ correctamente!');

        this.artistaStore.cargarPerfil(artista.id).subscribe({
          error: () => {
            this.errorClip.set(
              'El clip se subiÃ³, pero no se pudo actualizar el perfil.'
            );
          }
        });
      },
      error: err => {
        this.errorClip.set(
          err.error?.error ||
          'No se pudo subir el clip musical.'
        );
      }
    });
  }

  abrirFormularioSala(): void {
    this.tipoSala.set('GIRA');
    this.tituloSala.set('');
    this.lugarSala.set('');
    this.fechaSala.set('');
    this.errorSala.set('');
    this.mensajeSala.set('');
    this.mostrarFormularioSala.set(true);
  }

  guardarSala(): void {
    const artista = this.artistaStore.perfil();
    const titulo = this.tituloSala().trim();
    const lugar = this.lugarSala().trim();
    const fecha = this.fechaSala();

    if (!artista || !titulo || !lugar || !fecha) {
      this.errorSala.set('Completa todos los campos.');
      return;
    }

    if (titulo.length > 100 || lugar.length > 120) {
      this.errorSala.set('Revisa la longitud del tÃ­tulo o del lugar/enlace.');
      return;
    }

    if (new Date(fecha).getTime() <= Date.now()) {
      this.errorSala.set('La fecha debe ser futura.');
      return;
    }

    const datos: SalaRequest = {
      artistaId: artista.id,
      tipo: this.tipoSala(),
      titulo,
      lugar,
      fecha
    };

    this.cargandoSalas.set(true);
    this.errorSala.set('');
    this.mensajeSala.set('');

    this.salaService.crearSala(datos).pipe(
      finalize(() => this.cargandoSalas.set(false))
    ).subscribe({
      next: () => {
        this.mostrarFormularioSala.set(false);
        this.mensajeSala.set('Evento guardado correctamente.');
        this.artistaStore.cargarPerfil(artista.id).subscribe({
          error: () => this.errorSala.set('El evento se guardÃ³, pero no se pudo actualizar la lista.')
        });
      },
      error: err => {
        this.errorSala.set(
          err.error?.error || 'No se pudo guardar el evento.'
        );
      }
    });
  }

  eliminarSala(id: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista || !confirm('Â¿Eliminar este evento?')) return;

    this.cargandoSalas.set(true);
    this.errorSala.set('');
    this.mensajeSala.set('');

    this.salaService.eliminarSala(id).pipe(
      finalize(() => this.cargandoSalas.set(false))
    ).subscribe({
      next: () => {
        this.mensajeSala.set('Evento eliminado correctamente.');
        this.artistaStore.cargarPerfil(artista.id).subscribe();
      },
      error: err => {
        this.errorSala.set(
          err.error?.error || 'No se pudo eliminar el evento.'
        );
      }
    });
  }

  cancelarFormularioSala(): void {
    this.mostrarFormularioSala.set(false);
    this.errorSala.set('');
  }
  private generarSlug(nombre: string): string {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30)
      .replace(/-+$/g, '');
  }

  crearPerfilArtista(): void {
    const nombre = this.nombreArtistico().trim();
    const slug = this.slugPreview();
    const generoId = this.generoSeleccionado();

    this.artistaStore.limpiarError();

    if (!nombre) {
      this.artistaStore.limpiarError();
      return;
    }

    if (nombre.length > 80) {
      return;
    }

    if (!/^(?=.*[a-z])[a-z0-9-]{3,30}$/.test(slug)) {
      return;
    }

    if (generoId === null) return;

    const datos: CrearArtistaRequest = {
      nombre,
      slug,
      generoId
    };

    this.artistaStore.crearPerfil(datos).subscribe({
      next: () => {
        this.modalCrearArtista.set(false);
        this.nombreArtistico.set('');
        this.generoSeleccionado.set(null);
        this.mensaje.set('Â¡Tu perfil de artista fue creado correctamente!');
      },
      error: () => {
        // El mensaje del error se conserva en ArtistaStore.
      }
    });
  }

  abrirFormularioAlbum(): void {
    this.albumEnEdicion.set(null);
    this.tituloAlbum.set('');
    this.anioAlbum.set(new Date().getFullYear());
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');
    this.mostrarFormularioAlbum.set(true);
  }

  editarAlbum(id: number): void {
    const artista = this.artistaStore.perfil();
    const album = artista?.albumes.find(item => item.id === id);

    if (!album) return;

    this.albumEnEdicion.set(album.id);
    this.tituloAlbum.set(album.titulo);
    this.anioAlbum.set(album.anio);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');
    this.mostrarFormularioAlbum.set(true);
  }

  guardarAlbum(): void {
    const artista = this.artistaStore.perfil();
    const titulo = this.tituloAlbum().trim();
    const anio = this.anioAlbum();

    if (!artista || !titulo || !anio || anio < 1900 || anio > 2100) {
      this.errorDiscografia.set('Ingresa un tÃ­tulo y un aÃ±o vÃ¡lido.');
      return;
    }

    const datos: AlbumRequest = {
      artistaId: artista.id,
      titulo,
      anio
    };

    this.cargandoDiscografia.set(true);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');

    const peticion = this.albumEnEdicion() !== null
      ? this.albumService.actualizarAlbum(this.albumEnEdicion()!, datos)
      : this.albumService.crearAlbum(datos);

    peticion.pipe(
      finalize(() => this.cargandoDiscografia.set(false))
    ).subscribe({
      next: () => {
        this.mostrarFormularioAlbum.set(false);
        this.mensajeDiscografia.set('Ãlbum guardado correctamente.');
        this.artistaStore.cargarPerfil(artista.id).subscribe({
          error: () => this.errorDiscografia.set('El Ã¡lbum se guardÃ³, pero no se pudo actualizar la lista.')
        });
      },
      error: err => {
        this.errorDiscografia.set(
          err.error?.error || 'No se pudo guardar el Ã¡lbum.'
        );
      }
    });
  }

  eliminarAlbum(id: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista || !confirm('Â¿Eliminar este Ã¡lbum y todas sus canciones?')) return;

    this.cargandoDiscografia.set(true);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');

    this.albumService.eliminarAlbum(id).pipe(
      finalize(() => this.cargandoDiscografia.set(false))
    ).subscribe({
      next: () => {
        this.mensajeDiscografia.set('Ãlbum eliminado correctamente.');
        this.artistaStore.cargarPerfil(artista.id).subscribe();
      },
      error: err => {
        this.errorDiscografia.set(
          err.error?.error || 'No se pudo eliminar el Ã¡lbum.'
        );
      }
    });
  }

  cancelarFormularioAlbum(): void {
    this.mostrarFormularioAlbum.set(false);
    this.albumEnEdicion.set(null);
    this.errorDiscografia.set('');
  }
  abrirFormularioCancion(albumId: number): void {
    this.cancionEnEdicion.set(null);
    this.albumSeleccionado.set(albumId);
    this.tituloCancion.set('');
    this.numeroPista.set(null);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');
    this.mostrarFormularioCancion.set(true);
  }

  editarCancion(id: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista) return;

    for (const album of artista.albumes) {
      const cancion = album.canciones.find(item => item.id === id);

      if (cancion) {
        this.cancionEnEdicion.set(cancion.id);
        this.albumSeleccionado.set(album.id);
        this.tituloCancion.set(cancion.titulo);
        this.numeroPista.set(cancion.numeroPista);
        this.errorDiscografia.set('');
        this.mensajeDiscografia.set('');
        this.mostrarFormularioCancion.set(true);
        return;
      }
    }
  }

  guardarCancion(): void {
    const albumId = this.albumSeleccionado();
    const titulo = this.tituloCancion().trim();
    const numero = this.numeroPista();

    if (!albumId || !titulo || !numero || numero < 1) {
      this.errorDiscografia.set('Ingresa un tÃ­tulo y un nÃºmero de pista vÃ¡lido.');
      return;
    }

    const datos: CancionRequest = {
      albumId,
      titulo,
      numeroPista: numero
    };

    this.cargandoDiscografia.set(true);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');

    const peticion = this.cancionEnEdicion() !== null
      ? this.cancionService.actualizarCancion(this.cancionEnEdicion()!, datos)
      : this.cancionService.crearCancion(datos);

    peticion.pipe(
      finalize(() => this.cargandoDiscografia.set(false))
    ).subscribe({
      next: () => {
        const artistaId = this.artistaStore.perfil()?.id;

        this.mostrarFormularioCancion.set(false);
        this.mensajeDiscografia.set('CanciÃ³n guardada correctamente.');

        if (artistaId) {
          this.artistaStore.cargarPerfil(artistaId).subscribe({
            error: () => this.errorDiscografia.set('La canciÃ³n se guardÃ³, pero no se pudo actualizar la lista.')
          });
        }
      },
      error: err => {
        this.errorDiscografia.set(
          err.error?.error || 'No se pudo guardar la canciÃ³n.'
        );
      }
    });
  }

  eliminarCancion(id: number): void {
    const artistaId = this.artistaStore.perfil()?.id;

    if (!artistaId || !confirm('Â¿Eliminar esta canciÃ³n?')) return;

    this.cargandoDiscografia.set(true);
    this.errorDiscografia.set('');
    this.mensajeDiscografia.set('');

    this.cancionService.eliminarCancion(id).pipe(
      finalize(() => this.cargandoDiscografia.set(false))
    ).subscribe({
      next: () => {
        this.mensajeDiscografia.set('CanciÃ³n eliminada correctamente.');
        this.artistaStore.cargarPerfil(artistaId).subscribe();
      },
      error: err => {
        this.errorDiscografia.set(
          err.error?.error || 'No se pudo eliminar la canciÃ³n.'
        );
      }
    });
  }

  cancelarFormularioCancion(): void {
    this.mostrarFormularioCancion.set(false);
    this.cancionEnEdicion.set(null);
    this.errorDiscografia.set('');
  }
  private procesarFirmaPendiente(): void {
    const clave = 'melodic_vault_firma_pendiente';
    const idGuardado = localStorage.getItem(clave);

    if (!idGuardado) return;

    const artistaId = Number(idGuardado);

    if (!Number.isInteger(artistaId) || artistaId <= 0) {
      localStorage.removeItem(clave);
      this.error.set('La firma pendiente no es vÃ¡lida.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.artistaService.firmar(artistaId).pipe(
      finalize(() => this.cargando.set(false))
    ).subscribe({
      next: respuesta => {
        localStorage.removeItem(clave);
        this.mensaje.set(`Â¡Ya eres el firmante #${respuesta.numero}!`);
        this.router.navigate(['/']);
      },
      error: err => {
        this.error.set(err.error?.error ||
          'No se pudo completar la firma. Puedes intentarlo desde Descubrir.');
      }
    });
  }

  abrirModalEliminarPerfil(id: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista || artista.id !== id || this.eliminandoPerfil()) {
      return;
    }

    this.errorEliminarPerfil.set('');
    this.idPerfilAEliminar.set(id);
    this.modalEliminarPerfil.set(true);
  }

  cerrarModalEliminarPerfil(): void {
    if (this.eliminandoPerfil()) return;

    this.modalEliminarPerfil.set(false);
    this.idPerfilAEliminar.set(null);
  }

  confirmarEliminarPerfil(): void {
    const id = this.idPerfilAEliminar();

    if (id === null || this.eliminandoPerfil()) return;

    this.modalEliminarPerfil.set(false);
    this.idPerfilAEliminar.set(null);
    this.eliminarPerfilArtista(id);
  }
  eliminarPerfilArtista(id: number): void {
    const artista = this.artistaStore.perfil();

    if (!artista || artista.id !== id || this.eliminandoPerfil()) {
      return;
    }

    this.eliminandoPerfil.set(true);
    this.errorEliminarPerfil.set('');
    this.mensajeEliminarPerfil.set('');

    this.artistaService.eliminarArtista(id).pipe(
      finalize(() => this.eliminandoPerfil.set(false))
    ).subscribe({
      next: () => {
        this.auth.actualizarArtistaId(null);
        this.artistaStore.limpiarPerfil();
        this.modoEdicionArtista.set(false);
        this.archivoClip.set(null);

        this.mensajeEliminarPerfil.set(
          'Tu perfil de artista fue eliminado. Tu cuenta FAN sigue activa.'
        );
      },
      error: err => {
        this.errorEliminarPerfil.set(
          err.error?.error ||
          'No se pudo eliminar tu perfil de artista.'
        );
      }
    });
  }
  cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.artistaStore.limpiarPerfil();
    this.modalCrearArtista.set(false);
    this.email.set('');
    this.password.set('');
    this.ciudad.set('');
    this.mensaje.set('');
    this.error.set('');
    this.modo.set('login');
  }

  cargarMisMedallas(): void {
    if (!this.auth.estaAutenticado()) return;

    this.cargandoMedallas.set(true);
    this.errorMedallas.set('');

    this.artistaService.obtenerMisMedallas().pipe(
      finalize(() => this.cargandoMedallas.set(false))
    ).subscribe({
      next: respuesta => this.medallas.set(respuesta),
      error: () => this.errorMedallas.set('No se pudieron cargar tus medallas.')
    });
  }}


