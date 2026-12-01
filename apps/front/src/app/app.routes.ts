import { Route } from '@angular/router';
import { adminGuard } from './core/guards/auth.guard';
import { AppShellComponent } from './core/layout/app-shell/app-shell.component';

export const appRoutes: Route[] = [
  {
    path: 'auth',
    loadComponent: () =>
      import('./features/auth/auth-page/auth-page.component').then(
        (m) => m.AuthPageComponent,
      ),
  },
  {
    path: 'auth/forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
  },
  {
    path: '',
    component: AppShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'auth' },
      {
        path: 'home',
        loadComponent: () =>
          import('./features/home/home-page/home-page.component').then(
            (m) => m.HomePageComponent,
          ),
      },
      {
        path: 'explore',
        loadComponent: () =>
          import('./features/explore/explore-page/explore-page.component').then(
            (m) => m.ExplorePageComponent,
          ),
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./features/bookings/bookings-list/bookings-list.component').then(
            (m) => m.BookingsListComponent,
          ),
      },
      {
        path: 'bookings/new',
        loadComponent: () =>
          import('./features/bookings/booking-create/booking-create.component').then(
            (m) => m.BookingCreateComponent,
          ),
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications-page/notifications-page.component').then(
            (m) => m.NotificationsPageComponent,
          ),
      },
      {
        path: 'matches',
        loadComponent: () =>
          import('./features/community/open-matches/open-matches-page.component').then(
            (m) => m.OpenMatchesPageComponent,
          ),
      },
      {
        path: 'tournaments',
        loadComponent: () =>
          import('./features/community/tournaments/tournaments-page.component').then(
            (m) => m.TournamentsPageComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile-page/profile-page.component').then(
            (m) => m.ProfilePageComponent,
          ),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/club-admin-page/club-admin-page.component').then(
            (m) => m.ClubAdminPageComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'auth' },
];
