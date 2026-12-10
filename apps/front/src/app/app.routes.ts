import { inject } from '@angular/core';
import { Route } from '@angular/router';
import { adminOnlyGuard } from './core/auth/guards/admin-only.guard';
import { guestOnlyGuard } from './core/auth/guards/guest-only.guard';
import { SessionService } from './core/auth/session.service';
import { backendReadyGuard } from './core/config/guards/backend-ready.guard';

export const appRoutes: Route[] = [
  {
    path: '',
    canActivateChild: [backendReadyGuard],
    children: [
      {
        path: 'auth',
        canActivate: [guestOnlyGuard],
        loadComponent: () =>
          import('./core/layout/pages/auth/auth.component').then(
            (m) => m.AuthComponent,
          ),
      },
      {
        path: 'auth/recuperar',
        canActivate: [guestOnlyGuard],
        loadComponent: () =>
          import('./core/layout/pages/components-password-recovery/components-password-recovery.component').then(
            (m) => m.ComponentsPasswordRecoveryComponent,
          ),
      },
      {
        path: 'password-recovery',
        redirectTo: '/auth/recuperar',
        pathMatch: 'full',
      },
      {
        path: 'explorar',
        loadComponent: () =>
          import('./core/layout/pages/components-explorer/components-explorer.component').then(
            (m) => m.ComponentsExplorer,
          ),
      },
      { path: 'explorer', redirectTo: '/explorar', pathMatch: 'full' },
      {
        path: 'admin',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./core/layout/pages/panel_admin/panel-admin.component').then(
            (m) => m.PanelAdminComponent,
          ),
      },
      { path: 'panel-admin', redirectTo: '/admin', pathMatch: 'full' },
      { path: 'perfil', redirectTo: '/admin', pathMatch: 'full' },
      {
        path: 'reservas',
        loadComponent: () =>
          import('./core/layout/pages/components-my-reservations/components-my-reservations.component').then(
            (m) => m.ComponentsMyReservationsComponent,
          ),
      },
      { path: 'my-reservations', redirectTo: '/reservas', pathMatch: 'full' },
      {
        path: 'reservar',
        loadComponent: () =>
          import('./core/layout/pages/components-book-a-time-slot/components-book-a-time-slot.component').then(
            (m) => m.ComponentsBookATimeSlotComponent,
          ),
      },
      {
        path: 'reservar/:courtId',
        loadComponent: () =>
          import('./core/layout/pages/components-book-a-time-slot/components-book-a-time-slot.component').then(
            (m) => m.ComponentsBookATimeSlotComponent,
          ),
      },
      { path: 'book-a-time-slot', redirectTo: '/reservar', pathMatch: 'full' },
      {
        path: 'partidos',
        loadComponent: () =>
          import('./core/layout/pages/components-open-match/components-open-match.component').then(
            (m) => m.ComponentsOpenMatch,
          ),
      },
      { path: 'open-match', redirectTo: '/partidos', pathMatch: 'full' },
      {
        path: 'torneos',
        loadComponent: () =>
          import('./core/layout/pages/components-tournaments/components-tournaments.component').then(
            (m) => m.ComponentsTournaments,
          ),
      },
      { path: 'tournaments', redirectTo: '/torneos', pathMatch: 'full' },
      {
        path: 'preview',
        loadComponent: () =>
          import('./core/layout/pages/components-preview/components-preview.component').then(
            (m) => m.ComponentsPreview,
          ),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () =>
          inject(SessionService).isAuthenticated() ? '/explorar' : '/auth',
      },
    ],
  },
];
