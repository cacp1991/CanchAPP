import { InjectionToken } from '@angular/core';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});

export const MAPBOX_ACCESS_TOKEN = new InjectionToken<string>(
  'MAPBOX_ACCESS_TOKEN',
  {
    providedIn: 'root',
    factory: () =>
      (globalThis as { __CANCHAPP_MAPBOX_TOKEN__?: string })
        .__CANCHAPP_MAPBOX_TOKEN__ ?? '',
  },
);

export const API_ENDPOINTS = {
  users: 'users',
  userLocations: 'user-locations',
  userBiometricDevices: 'user-biometric-devices',
  passwordResetTokens: 'password-reset-tokens',
  disciplines: 'disciplines',
  venues: 'venues',
  courts: 'courts',
  reservations: 'reservations',
  payments: 'payments',
  notifications: 'notifications',
  openMatches: 'open-matches',
  openMatchParticipants: 'open-match-participants',
  tournaments: 'tournaments',
  tournamentEnrollments: 'tournament-enrollments',
  demoSeed: 'demo-seed',
} as const;
