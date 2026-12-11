import { Routes, UrlMatcher, UrlSegment } from '@angular/router';

const perfilPublicoMatcher: UrlMatcher = (segments) => {
  if (
    segments.length === 1 &&
    segments[0].path.startsWith('@') &&
    segments[0].path.length > 1
  ) {
    return {
      consumed: [segments[0]],
      posParams: {
        slug: new UrlSegment(segments[0].path.substring(1), {})
      }
    };
  }

  return null;
};

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/descubrir/descubrir').then(m => m.Descubrir)
  },
  {
    path: 'mi-perfil',
    loadComponent: () =>
      import('./features/mi-perfil/mi-perfil').then(m => m.MiPerfil)
  },
  {
    matcher: perfilPublicoMatcher,
    loadComponent: () =>
      import('./features/perfil-publico/perfil-publico').then(m => m.PerfilPublico)
  },
  { path: '**', redirectTo: '' }
];
