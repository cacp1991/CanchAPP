import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: 'auth',
    loadComponent: () =>
      import('./core/layout/pages/auth/auth.component').then(
        (m) => m.AuthComponent,
      ),
  },
  {
    path: 'preview',
    loadComponent: () =>
      import('./core/layout/pages/components-preview/components-preview.component').then(
        (m) => m.ComponentsPreview,
      ),
  },
  { path: '', redirectTo: '/auth', pathMatch: 'full' },
];
