import '@angular/compiler';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '../consts/api.const';
import { CanchappApiService } from './canchapp-api.service';

describe('CanchappApiService (13 backend APIs)', () => {
  let httpMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    patch: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let service: CanchappApiService;

  beforeEach(() => {
    httpMock = {
      get: vi.fn(() => of([])),
      post: vi.fn(() => of({})),
      put: vi.fn(() => of({})),
      patch: vi.fn(() => of({})),
      delete: vi.fn(() => of(undefined)),
    };

    const injector = Injector.create({
      providers: [
        { provide: HttpClient, useValue: httpMock },
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    service = runInInjectionContext(injector, () => new CanchappApiService());
  });

  it('calls auth, user, biometric and password-reset endpoints', () => {
    service.loginUser({ email: 'a@b.co', password: '123' });
    expect(httpMock.post).toHaveBeenCalledWith('/api/users/login', {
      email: 'a@b.co',
      password: '123',
    });

    service.getUsers({ role: 'admin', email: 'a@b.co' });
    const usersOpts = httpMock.get.mock.calls[0][1] as { params: HttpParams };
    expect(httpMock.get.mock.calls[0][0]).toBe('/api/users');
    expect(usersOpts.params.get('role')).toBe('admin');

    service.verifyBiometricDevice('bio-uuid', true);
    expect(httpMock.patch).toHaveBeenCalledWith(
      '/api/user-biometric-devices/bio-uuid/verify',
      { success: true },
    );

    service.consumePasswordResetToken('tok-uuid');
    expect(httpMock.patch).toHaveBeenCalledWith(
      '/api/password-reset-tokens/tok-uuid/consume',
      {},
    );
  });

  it('calls disciplines, venues, courts, reservations, payments and notifications endpoints', () => {
    service.getDisciplines(true);
    service.getVenues({ lat: 4.66, lng: -74.05, q: 'Zona T' });
    service.getCourts({ venueId: 'v-1', active: true });
    service.createReservation({
      user_id: 'u-1',
      court_id: 'c-1',
      booking_date: '2026-12-10',
      start_time: '19:00',
      end_time: '20:00',
      total_cop: 90000,
    });
    service.cancelReservation('res-1');
    service.createPayment({ reservation_id: 'res-1', amount_cop: 90000 });
    service.markNotificationAsRead('not-1');

    expect(httpMock.get.mock.calls[0][0]).toBe('/api/disciplines');
    expect(httpMock.get.mock.calls[1][0]).toBe('/api/venues');
    expect(httpMock.get.mock.calls[2][0]).toBe('/api/courts');
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/reservations',
      expect.objectContaining({ court_id: 'c-1' }),
    );
    expect(httpMock.patch).toHaveBeenCalledWith(
      '/api/reservations/res-1/cancel',
      {},
    );
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/payments',
      expect.objectContaining({ amount_cop: 90000 }),
    );
    expect(httpMock.patch).toHaveBeenCalledWith(
      '/api/notifications/not-1/read',
      {},
    );
  });

  it('calls open matches, participants, tournaments and enrollments endpoints', () => {
    service.getOpenMatches({ status: 'Abierto' });
    service.joinOpenMatch({ match_id: 'm-1', user_id: 'u-1' });
    service.leaveOpenMatch('m-1', 'u-1');
    service.getTournaments({ status: 'Abierto' });
    service.enrollInTournament({ tournament_id: 't-1', user_id: 'u-1' });
    service.leaveTournament('t-1', 'u-1');

    expect(httpMock.get.mock.calls[0][0]).toBe('/api/open-matches');
    expect(httpMock.post).toHaveBeenCalledWith('/api/open-match-participants', {
      match_id: 'm-1',
      user_id: 'u-1',
    });
    expect(httpMock.delete).toHaveBeenCalledWith(
      '/api/open-match-participants/m-1/u-1',
    );
    expect(httpMock.get.mock.calls[1][0]).toBe('/api/tournaments');
    expect(httpMock.post).toHaveBeenCalledWith('/api/tournament-enrollments', {
      tournament_id: 't-1',
      user_id: 'u-1',
    });
    expect(httpMock.delete).toHaveBeenCalledWith(
      '/api/tournament-enrollments/t-1/u-1',
    );
  });
});
