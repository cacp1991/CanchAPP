import { InjectionToken } from '@angular/core';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});

export const API_ENDPOINTS = {
  users: 'users',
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
} as const;
