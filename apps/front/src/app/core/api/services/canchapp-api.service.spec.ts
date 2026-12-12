import '@angular/compiler';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { firstValueFrom, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RuntimeConfigService } from '../../config/services/runtime-config.service';
import { API_BASE_URL } from '../consts/api.const';
import {
  CanchappApiService,
  formatClubDisplayName,
} from './canchapp-api.service';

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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls auth, user, biometric and password-reset endpoints', () => {
    service.loginUser({ email: 'a@b.co', password: '123' });
    expect(httpMock.post).toHaveBeenCalledWith('/api/users/login', {
      email: 'a@b.co',
      password: '123',
    });

    service.requestGoogleCode({ email: 'a@gmail.com', full_name: 'Ana' });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/users/google/request-code',
      { email: 'a@gmail.com', full_name: 'Ana' },
    );

    service.verifyGoogleCode({
      email: 'a@gmail.com',
      code: '123456',
      full_name: 'Ana',
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/users/google/verify-code',
      { email: 'a@gmail.com', code: '123456', full_name: 'Ana' },
    );

    service.loginWithGoogleOAuth({ credential: 'jwt-google' });
    expect(httpMock.post).toHaveBeenCalledWith('/api/users/google/oauth', {
      credential: 'jwt-google',
    });

    service.extractGoogleOAuthProfile({ credential: 'jwt-google-profile' });
    expect(httpMock.post).toHaveBeenCalledWith('/api/users/google/profile', {
      credential: 'jwt-google-profile',
    });

    service.getUsers({ role: 'admin', email: 'a@b.co' });
    const usersOpts = httpMock.get.mock.calls[0][1] as { params: HttpParams };
    expect(httpMock.get.mock.calls[0][0]).toBe('/api/users');
    expect(usersOpts.params.get('role')).toBe('admin');

    service.getGoogleOAuthConfig();
    expect(httpMock.get).toHaveBeenCalledWith('/api/users/google/config');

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

    service.requestPasswordResetLink({
      email: 'user@canchapp.com',
      redirectBaseUrl: 'http://localhost:4200',
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/password-reset-tokens/request-link',
      { email: 'user@canchapp.com', redirectBaseUrl: 'http://localhost:4200' },
    );

    service.validatePasswordResetToken('raw-tok');
    const validateCall = httpMock.get.mock.calls.at(-1)!;
    expect(validateCall[0]).toBe('/api/password-reset-tokens/validate');
    expect(validateCall[1].params.get('token')).toBe('raw-tok');

    service.resetPasswordWithToken({
      token: 'raw-tok',
      newPassword: 'CanchApp2026',
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/password-reset-tokens/reset-password',
      { token: 'raw-tok', newPassword: 'CanchApp2026' },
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

  it('covers remaining CRUD methods and optional filter branches across all 13 APIs', () => {
    service.getUsers();
    service.createUser({
      full_name: 'Ana',
      email: 'ana@canchapp.co',
      password: 'secret',
    });
    service.updateUser('u-1', { full_name: 'Ana M.' });

    service.getBiometricDevices('u-1');
    service.getBiometricDevices();
    service.createBiometricDevice({
      user_id: 'u-1',
      device_fingerprint: 'fp-pixel-9',
      public_key: 'pub-key-1',
      enabled: true,
    });
    service.getBiometricRegisterOptions({ email: 'a@gmail.com' });
    service.verifyBiometricRegistration({
      email: 'a@gmail.com',
      response: {
        id: 'c1',
        rawId: 'c1',
        type: 'public-key',
        clientExtensionResults: {},
        response: { clientDataJSON: 'cdj', attestationObject: 'att' },
      },
    });
    service.confirmBiometricRegistration({
      email: 'a@gmail.com',
      code: '123456',
    });
    service.getBiometricLoginOptions('a@gmail.com');
    service.verifyBiometricLogin({
      email: 'a@gmail.com',
      response: {
        id: 'c1',
        rawId: 'c1',
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: 'cdj',
          authenticatorData: 'ad',
          signature: 'sig',
        },
      },
    });
    service.recordBiometricLoginFailure('a@gmail.com');
    service.registerBiometricPattern({
      user_id: 'u-1',
      pattern: '1-2-5-8',
    });
    service.verifyBiometricPatternLogin({
      email: 'a@gmail.com',
      pattern: '1-2-5-8',
    });
    service.revokeBiometricDevice('bio-uuid');

    service.createPasswordResetToken({
      user_id: 'u-1',
      token_hash: 'hash-123',
    });
    service.getDisciplines();

    service.getVenues({ city: 'Bogota' });
    service.getVenues();
    service.createVenue({
      admin_user_id: 'u-admin',
      name: 'Sede Norte',
      neighborhood: 'Cedritos',
      city: 'Bogota',
      address: 'Cll 127',
      latitude: 4.71,
      longitude: -74.03,
    });

    service.getCourts({ disciplineId: 'd-1' });
    service.getCourts();
    service.createCourt({
      venue_id: 'v-1',
      discipline_id: 'd-1',
      name: 'Cancha 1',
      open_time: '06:00',
      close_time: '22:00',
      hourly_rate_cop: 95000,
    });

    service.getReservations({
      userId: 'u-1',
      courtId: 'c-1',
      status: 'Confirmada',
      bookingDate: '2026-12-10',
    });
    service.getReservations();

    service.getPayments({ reservationId: 'r-1', status: 'Pagado' });
    service.getPayments();
    service.markPaymentAsPaid('pay-1', 'EXT-1');
    service.markPaymentAsPaid('pay-2');

    service.getNotifications('u-1', true);
    service.getNotifications();

    service.getOpenMatches({
      disciplineId: 'd-1',
      skillLevel: 'Intermedio',
      status: 'Abierto',
    });
    service.getOpenMatches();

    service.getOpenMatchParticipants('m-1', 'u-1');
    service.getOpenMatchParticipants();

    service.getTournaments({
      disciplineId: 'd-1',
      venueId: 'v-1',
      status: 'Abierto',
    });
    service.getTournaments();
    service.createTournament({
      created_by_admin_id: 'u-admin',
      name: 'Copa Padel',
      discipline_id: 'd-1',
      venue_id: 'v-1',
      event_date: '2026-12-20',
      prize_cop: 1000000,
      max_slots: 16,
    });

    service.getTournamentEnrollments('t-1', 'u-1');
    service.getTournamentEnrollments();

    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/users',
      expect.objectContaining({ email: 'ana@canchapp.co' }),
    );
    expect(httpMock.put).toHaveBeenCalledWith('/api/users/u-1', {
      full_name: 'Ana M.',
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/venues',
      expect.objectContaining({ name: 'Sede Norte' }),
    );
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/courts',
      expect.objectContaining({ name: 'Cancha 1' }),
    );
    expect(httpMock.patch).toHaveBeenCalledWith('/api/payments/pay-1/pay', {
      external_ref: 'EXT-1',
    });
    expect(httpMock.patch).toHaveBeenCalledWith('/api/payments/pay-2/pay', {});
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/tournaments',
      expect.objectContaining({ name: 'Copa Padel' }),
    );
    expect(httpMock.get).toHaveBeenCalled();
  });

  it('calls map venues, compound venue-court, and user-locations endpoints', () => {
    service.getVenuesForMap({
      lat: 4.66,
      lng: -74.05,
      radiusKm: 15,
      neLat: 4.8,
      neLng: -73.9,
      swLat: 4.5,
      swLng: -74.2,
    });
    expect(httpMock.get).toHaveBeenCalledWith(
      '/api/venues/map',
      expect.objectContaining({ params: expect.any(HttpParams) }),
    );

    service.getMapConfig();
    expect(httpMock.get).toHaveBeenCalledWith('/api/venues/map-config');

    service.createVenueWithCourt({
      admin_user_id: 'u-1',
      venue_name: 'Complejo Rural #101',
      neighborhood: 'Vereda El Hatillo',
      city: 'Barbosa',
      department: 'Antioquia',
      territory_type: 'vereda',
      address: 'Km 4',
      latitude: 6.438,
      longitude: -75.331,
      is_mock_data: true,
      discipline_id: 'd-1',
      court_name: 'Cancha 1',
      open_time: '07:00',
      close_time: '22:00',
      hourly_rate_cop: 95000,
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/venues/with-court',
      expect.objectContaining({ venue_name: 'Complejo Rural #101' }),
    );

    service.getUserLocations('u-1');
    service.getUserLocations();
    service.createUserLocation({
      user_id: 'u-1',
      label: 'Vereda El Hatillo',
      territory_type: 'vereda',
      city: 'Barbosa',
      latitude: 6.438,
      longitude: -75.331,
      is_default: true,
    });
    service.setDefaultUserLocation('loc-1');
    service.deleteUserLocation('loc-1');

    expect(httpMock.post).toHaveBeenCalledWith(
      '/api/user-locations',
      expect.objectContaining({ label: 'Vereda El Hatillo' }),
    );
    expect(httpMock.patch).toHaveBeenCalledWith(
      '/api/user-locations/loc-1/default',
      {},
    );
    expect(httpMock.delete).toHaveBeenCalledWith('/api/user-locations/loc-1');

    service.bootstrapDemoData({ forceMore: true, centersCount: 4 });
    expect(httpMock.post).toHaveBeenCalledWith('/api/demo-seed/bootstrap', {
      forceMore: true,
      centersCount: 4,
    });

    service.bootstrapMapPoint({ lat: 6.438, lng: -75.331 });
    expect(httpMock.post).toHaveBeenCalledWith('/api/demo-seed/point', {
      lat: 6.438,
      lng: -75.331,
    });
  });

  it('strips # suffix from club display names in visual responses', async () => {
    expect(
      formatClubDisplayName('Arena Sport Ciudad Jardín Vóley Playa #IORE'),
    ).toBe('Arena Sport Ciudad Jardín Vóley Playa');
    expect(formatClubDisplayName('Club Norte')).toBe('Club Norte');

    httpMock.get.mockReturnValueOnce(
      of([
        {
          id: 'v-1',
          name: 'Arena Sport Ciudad Jardín Vóley Playa #IORE',
        },
      ]),
    );
    const venues = await firstValueFrom(service.getVenues());
    expect(venues[0].name).toBe('Arena Sport Ciudad Jardín Vóley Playa');

    httpMock.get.mockReturnValueOnce(
      of([
        {
          id: 'v-2',
          name: 'Parque Deportivo Alfaguara #Z7YM',
        },
      ]),
    );
    const mapVenues = await firstValueFrom(service.getVenuesForMap());
    expect(mapVenues[0].name).toBe('Parque Deportivo Alfaguara');

    httpMock.post.mockReturnValueOnce(
      of({
        venue: { id: 'v-3', name: 'Club Atlético #QQVM' },
      }),
    );
    const pointRes = await firstValueFrom(
      service.bootstrapMapPoint({ lat: 3.3, lng: -76.5 }),
    );
    expect(pointRes.venue.name).toBe('Club Atlético');
  });

  it('resolves URLs dynamically from RuntimeConfigService after load()', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        apiBaseUrl: 'https://canchapp-3ky5.onrender.com/api',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const runtimeConfig = new RuntimeConfigService();
    const injector = Injector.create({
      providers: [
        { provide: HttpClient, useValue: httpMock },
        { provide: RuntimeConfigService, useValue: runtimeConfig },
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    const dynamicService = runInInjectionContext(
      injector,
      () => new CanchappApiService(),
    );

    await runtimeConfig.load();

    dynamicService.getGoogleOAuthConfig();
    expect(httpMock.get).toHaveBeenCalledWith(
      'https://canchapp-3ky5.onrender.com/api/users/google/config',
    );

    dynamicService.verifyBiometricPatternLogin({
      email: 'a@b.co',
      pattern: '1-2-3-4',
    });
    expect(httpMock.post).toHaveBeenCalledWith(
      'https://canchapp-3ky5.onrender.com/api/user-biometric-devices/pattern/login',
      { email: 'a@b.co', pattern: '1-2-3-4' },
    );
  });
});
