import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../consts/api.const';
import { RuntimeConfigService } from '../../config/services/runtime-config.service';
import type {
  ApiBootstrapPointPayload,
  ApiBootstrapPointResponse,
  ApiCourt,
  ApiCreateBiometricDevicePayload,
  ApiCreateCourtPayload,
  ApiCreatePasswordResetTokenPayload,
  ApiCreatePaymentPayload,
  ApiCreateReservationPayload,
  ApiCreateTournamentEnrollmentPayload,
  ApiCreateTournamentPayload,
  ApiCreateUserLocationPayload,
  ApiCreateUserPayload,
  ApiCreateVenuePayload,
  ApiCreateVenueWithCourtPayload,
  ApiCreateVenueWithCourtResponse,
  ApiDemoSeedRequest,
  ApiDemoSeedResult,
  ApiDiscipline,
  ApiGoogleCodeRequestPayload,
  ApiGoogleCodeRequestResponse,
  ApiGoogleCodeVerifyPayload,
  ApiGoogleCodeVerifyResponse,
  ApiGoogleOAuthConfig,
  ApiGoogleOAuthLoginPayload,
  ApiGoogleOAuthProfile,
  ApiJoinOpenMatchPayload,
  ApiLoginPayload,
  ApiMapConfig,
  ApiNotification,
  ApiOpenMatch,
  ApiOpenMatchParticipant,
  ApiOpenMatchSkillLevel,
  ApiOpenMatchStatus,
  ApiPasswordResetToken,
  ApiPayment,
  ApiPaymentStatus,
  ApiRegisterBiometricPatternPayload,
  ApiRegisterBiometricPatternResponse,
  ApiRequestPasswordResetPayload,
  ApiRequestPasswordResetResponse,
  ApiReservation,
  ApiReservationStatus,
  ApiResetPasswordPayload,
  ApiResetPasswordResponse,
  ApiTournament,
  ApiTournamentEnrollment,
  ApiTournamentStatus,
  ApiUpdateUserPayload,
  ApiUser,
  ApiUserBiometricDevice,
  ApiUserLocation,
  ApiUserRole,
  ApiValidatePasswordResetTokenResponse,
  ApiVenue,
  ApiVenueMapItem,
  ApiVerifyBiometricPatternPayload,
  ApiWebAuthnConfirmEmailResponse,
  ApiWebAuthnFailResponse,
  ApiWebAuthnLoginOptionsResponse,
  ApiWebAuthnLoginVerifyPayload,
  ApiWebAuthnLoginVerifyResponse,
  ApiWebAuthnRegisterOptionsResponse,
  ApiWebAuthnRegisterVerifyPayload,
  ApiWebAuthnRegisterVerifyResponse,
} from '../interfaz/api.interfaz';

/**
 * Cliente HTTP unificado para consumir los 13 módulos del backend NestJS + TypeORM.
 */
/** Elimina de la vista cualquier sufijo técnico a partir de `#` en nombres de clubes. */
export function formatClubDisplayName(name: string): string {
  const hashIndex = name.indexOf('#');
  return (hashIndex === -1 ? name : name.slice(0, hashIndex)).trim();
}

@Injectable({ providedIn: 'root' })
export class CanchappApiService {
  private readonly http = inject(HttpClient);
  private readonly runtimeConfig = inject(RuntimeConfigService, {
    optional: true,
  });
  private readonly fallbackBaseUrl = inject(API_BASE_URL);

  private get baseUrl(): string {
    return this.runtimeConfig?.isLoaded
      ? this.runtimeConfig.apiBaseUrl
      : this.fallbackBaseUrl;
  }

  private url(resource: string, suffix = ''): string {
    const cleanBase = this.baseUrl.replace(/\/+$/, '');
    const cleanResource = resource.replace(/^\/+/, '');
    return suffix
      ? `${cleanBase}/${cleanResource}/${suffix}`
      : `${cleanBase}/${cleanResource}`;
  }

  // --- 1. Users ---
  loginUser(payload: ApiLoginPayload): Observable<ApiUser> {
    return this.http.post<ApiUser>(
      this.url(API_ENDPOINTS.users, 'login'),
      payload,
    );
  }

  requestGoogleCode(
    payload: ApiGoogleCodeRequestPayload,
  ): Observable<ApiGoogleCodeRequestResponse> {
    return this.http.post<ApiGoogleCodeRequestResponse>(
      this.url(API_ENDPOINTS.users, 'google/request-code'),
      payload,
    );
  }

  verifyGoogleCode(
    payload: ApiGoogleCodeVerifyPayload,
  ): Observable<ApiGoogleCodeVerifyResponse> {
    return this.http.post<ApiGoogleCodeVerifyResponse>(
      this.url(API_ENDPOINTS.users, 'google/verify-code'),
      payload,
    );
  }

  getGoogleOAuthConfig(): Observable<ApiGoogleOAuthConfig> {
    return this.http.get<ApiGoogleOAuthConfig>(
      this.url(API_ENDPOINTS.users, 'google/config'),
    );
  }

  loginWithGoogleOAuth(
    payload: ApiGoogleOAuthLoginPayload,
  ): Observable<ApiGoogleCodeVerifyResponse> {
    return this.http.post<ApiGoogleCodeVerifyResponse>(
      this.url(API_ENDPOINTS.users, 'google/oauth'),
      payload,
    );
  }

  extractGoogleOAuthProfile(
    payload: ApiGoogleOAuthLoginPayload,
  ): Observable<ApiGoogleOAuthProfile> {
    return this.http.post<ApiGoogleOAuthProfile>(
      this.url(API_ENDPOINTS.users, 'google/profile'),
      payload,
    );
  }

  getUsers(filters?: {
    role?: ApiUserRole;
    email?: string;
  }): Observable<ApiUser[]> {
    let params = new HttpParams();
    if (filters?.role) params = params.set('role', filters.role);
    if (filters?.email) params = params.set('email', filters.email);
    return this.http.get<ApiUser[]>(this.url(API_ENDPOINTS.users), { params });
  }

  createUser(payload: ApiCreateUserPayload): Observable<ApiUser> {
    return this.http.post<ApiUser>(this.url(API_ENDPOINTS.users), payload);
  }

  updateUser(id: string, payload: ApiUpdateUserPayload): Observable<ApiUser> {
    return this.http.put<ApiUser>(this.url(API_ENDPOINTS.users, id), payload);
  }

  // --- 2. Biometric devices ---
  getBiometricDevices(userId?: string): Observable<ApiUserBiometricDevice[]> {
    let params = new HttpParams();
    if (userId) params = params.set('userId', userId);
    return this.http.get<ApiUserBiometricDevice[]>(
      this.url(API_ENDPOINTS.userBiometricDevices),
      { params },
    );
  }

  createBiometricDevice(
    payload: ApiCreateBiometricDevicePayload,
  ): Observable<ApiUserBiometricDevice> {
    return this.http.post<ApiUserBiometricDevice>(
      this.url(API_ENDPOINTS.userBiometricDevices),
      payload,
    );
  }

  verifyBiometricDevice(
    id: string,
    success: boolean,
  ): Observable<ApiUserBiometricDevice> {
    return this.http.patch<ApiUserBiometricDevice>(
      this.url(API_ENDPOINTS.userBiometricDevices, `${id}/verify`),
      { success },
    );
  }

  getBiometricRegisterOptions(payload: {
    email: string;
    device_name?: string;
  }): Observable<ApiWebAuthnRegisterOptionsResponse> {
    return this.http.post<ApiWebAuthnRegisterOptionsResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/register/options'),
      payload,
    );
  }

  verifyBiometricRegistration(
    payload: ApiWebAuthnRegisterVerifyPayload,
  ): Observable<ApiWebAuthnRegisterVerifyResponse> {
    return this.http.post<ApiWebAuthnRegisterVerifyResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/register/verify'),
      payload,
    );
  }

  confirmBiometricRegistration(payload: {
    email: string;
    code: string;
  }): Observable<ApiWebAuthnConfirmEmailResponse> {
    return this.http.post<ApiWebAuthnConfirmEmailResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/register/confirm'),
      payload,
    );
  }

  getBiometricLoginOptions(
    email: string,
  ): Observable<ApiWebAuthnLoginOptionsResponse> {
    return this.http.post<ApiWebAuthnLoginOptionsResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/login/options'),
      { email },
    );
  }

  verifyBiometricLogin(
    payload: ApiWebAuthnLoginVerifyPayload,
  ): Observable<ApiWebAuthnLoginVerifyResponse> {
    return this.http.post<ApiWebAuthnLoginVerifyResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/login/verify'),
      payload,
    );
  }

  recordBiometricLoginFailure(
    email: string,
  ): Observable<ApiWebAuthnFailResponse> {
    return this.http.post<ApiWebAuthnFailResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'webauthn/login/fail'),
      { email },
    );
  }

  registerBiometricPattern(
    payload: ApiRegisterBiometricPatternPayload,
  ): Observable<ApiRegisterBiometricPatternResponse> {
    return this.http.post<ApiRegisterBiometricPatternResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'pattern/register'),
      payload,
    );
  }

  verifyBiometricPatternLogin(
    payload: ApiVerifyBiometricPatternPayload,
  ): Observable<ApiWebAuthnLoginVerifyResponse> {
    return this.http.post<ApiWebAuthnLoginVerifyResponse>(
      this.url(API_ENDPOINTS.userBiometricDevices, 'pattern/login'),
      payload,
    );
  }

  revokeBiometricDevice(id: string): Observable<ApiUserBiometricDevice> {
    return this.http.patch<ApiUserBiometricDevice>(
      this.url(API_ENDPOINTS.userBiometricDevices, `${id}/revoke`),
      {},
    );
  }

  // --- 3. Password reset tokens ---
  createPasswordResetToken(
    payload: ApiCreatePasswordResetTokenPayload,
  ): Observable<ApiPasswordResetToken> {
    return this.http.post<ApiPasswordResetToken>(
      this.url(API_ENDPOINTS.passwordResetTokens),
      payload,
    );
  }

  consumePasswordResetToken(id: string): Observable<ApiPasswordResetToken> {
    return this.http.patch<ApiPasswordResetToken>(
      this.url(API_ENDPOINTS.passwordResetTokens, `${id}/consume`),
      {},
    );
  }

  requestPasswordResetLink(
    payload: ApiRequestPasswordResetPayload,
  ): Observable<ApiRequestPasswordResetResponse> {
    return this.http.post<ApiRequestPasswordResetResponse>(
      this.url(API_ENDPOINTS.passwordResetTokens, 'request-link'),
      payload,
    );
  }

  validatePasswordResetToken(
    token: string,
  ): Observable<ApiValidatePasswordResetTokenResponse> {
    const params = new HttpParams().set('token', token);
    return this.http.get<ApiValidatePasswordResetTokenResponse>(
      this.url(API_ENDPOINTS.passwordResetTokens, 'validate'),
      { params },
    );
  }

  resetPasswordWithToken(
    payload: ApiResetPasswordPayload,
  ): Observable<ApiResetPasswordResponse> {
    return this.http.post<ApiResetPasswordResponse>(
      this.url(API_ENDPOINTS.passwordResetTokens, 'reset-password'),
      payload,
    );
  }

  // --- 4. Disciplines ---
  getDisciplines(active?: boolean): Observable<ApiDiscipline[]> {
    let params = new HttpParams();
    if (active !== undefined) params = params.set('active', String(active));
    return this.http.get<ApiDiscipline[]>(this.url(API_ENDPOINTS.disciplines), {
      params,
    });
  }

  // --- 5. Venues ---
  getVenues(filters?: {
    q?: string;
    city?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    neLat?: number;
    neLng?: number;
    swLat?: number;
    swLng?: number;
  }): Observable<ApiVenue[]> {
    const params = this.buildVenueParams(filters);
    return this.http
      .get<ApiVenue[]>(this.url(API_ENDPOINTS.venues), {
        params,
      })
      .pipe(
        map((venues) =>
          venues.map((v) => ({ ...v, name: formatClubDisplayName(v.name) })),
        ),
      );
  }

  getVenuesForMap(filters?: {
    q?: string;
    city?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    neLat?: number;
    neLng?: number;
    swLat?: number;
    swLng?: number;
  }): Observable<ApiVenueMapItem[]> {
    const params = this.buildVenueParams(filters);
    return this.http
      .get<ApiVenueMapItem[]>(this.url(API_ENDPOINTS.venues, 'map'), {
        params,
      })
      .pipe(
        map((venues) =>
          venues.map((v) => ({ ...v, name: formatClubDisplayName(v.name) })),
        ),
      );
  }

  getMapConfig(): Observable<ApiMapConfig> {
    return this.http.get<ApiMapConfig>(
      this.url(API_ENDPOINTS.venues, 'map-config'),
    );
  }

  createVenue(payload: ApiCreateVenuePayload): Observable<ApiVenue> {
    return this.http
      .post<ApiVenue>(this.url(API_ENDPOINTS.venues), payload)
      .pipe(map((v) => ({ ...v, name: formatClubDisplayName(v.name) })));
  }

  createVenueWithCourt(
    payload: ApiCreateVenueWithCourtPayload,
  ): Observable<ApiCreateVenueWithCourtResponse> {
    return this.http
      .post<ApiCreateVenueWithCourtResponse>(
        this.url(API_ENDPOINTS.venues, 'with-court'),
        payload,
      )
      .pipe(
        map((res) => ({
          ...res,
          venue: {
            ...res.venue,
            name: formatClubDisplayName(res.venue.name),
          },
        })),
      );
  }

  // --- 5b. User locations ---
  getUserLocations(userId?: string): Observable<ApiUserLocation[]> {
    let params = new HttpParams();
    if (userId) params = params.set('userId', userId);
    return this.http.get<ApiUserLocation[]>(
      this.url(API_ENDPOINTS.userLocations),
      { params },
    );
  }

  createUserLocation(
    payload: ApiCreateUserLocationPayload,
  ): Observable<ApiUserLocation> {
    return this.http.post<ApiUserLocation>(
      this.url(API_ENDPOINTS.userLocations),
      payload,
    );
  }

  setDefaultUserLocation(id: string): Observable<ApiUserLocation> {
    return this.http.patch<ApiUserLocation>(
      this.url(API_ENDPOINTS.userLocations, `${id}/default`),
      {},
    );
  }

  deleteUserLocation(id: string): Observable<void> {
    return this.http.delete<void>(this.url(API_ENDPOINTS.userLocations, id));
  }

  private buildVenueParams(filters?: {
    q?: string;
    city?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    neLat?: number;
    neLng?: number;
    swLat?: number;
    swLng?: number;
  }): HttpParams {
    let params = new HttpParams();
    if (filters?.q) params = params.set('q', filters.q);
    if (filters?.city) params = params.set('city', filters.city);
    if (filters?.lat !== undefined) params = params.set('lat', filters.lat);
    if (filters?.lng !== undefined) params = params.set('lng', filters.lng);
    if (filters?.radiusKm !== undefined) {
      params = params.set('radiusKm', filters.radiusKm);
    }
    if (filters?.neLat !== undefined)
      params = params.set('neLat', filters.neLat);
    if (filters?.neLng !== undefined)
      params = params.set('neLng', filters.neLng);
    if (filters?.swLat !== undefined)
      params = params.set('swLat', filters.swLat);
    if (filters?.swLng !== undefined)
      params = params.set('swLng', filters.swLng);
    return params;
  }

  // --- 6. Courts ---
  getCourts(filters?: {
    venueId?: string;
    disciplineId?: string;
    active?: boolean;
  }): Observable<ApiCourt[]> {
    let params = new HttpParams();
    if (filters?.venueId) params = params.set('venueId', filters.venueId);
    if (filters?.disciplineId) {
      params = params.set('disciplineId', filters.disciplineId);
    }
    if (filters?.active !== undefined) {
      params = params.set('active', String(filters.active));
    }
    return this.http.get<ApiCourt[]>(this.url(API_ENDPOINTS.courts), {
      params,
    });
  }

  createCourt(payload: ApiCreateCourtPayload): Observable<ApiCourt> {
    return this.http.post<ApiCourt>(this.url(API_ENDPOINTS.courts), payload);
  }

  // --- 7. Reservations ---
  getReservations(filters?: {
    userId?: string;
    courtId?: string;
    status?: ApiReservationStatus;
    bookingDate?: string;
  }): Observable<ApiReservation[]> {
    let params = new HttpParams();
    if (filters?.userId) params = params.set('userId', filters.userId);
    if (filters?.courtId) params = params.set('courtId', filters.courtId);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.bookingDate) {
      params = params.set('bookingDate', filters.bookingDate);
    }
    return this.http.get<ApiReservation[]>(
      this.url(API_ENDPOINTS.reservations),
      { params },
    );
  }

  createReservation(
    payload: ApiCreateReservationPayload,
  ): Observable<ApiReservation> {
    return this.http.post<ApiReservation>(
      this.url(API_ENDPOINTS.reservations),
      payload,
    );
  }

  cancelReservation(id: string): Observable<ApiReservation> {
    return this.http.patch<ApiReservation>(
      this.url(API_ENDPOINTS.reservations, `${id}/cancel`),
      {},
    );
  }

  // --- 8. Payments ---
  getPayments(filters?: {
    reservationId?: string;
    status?: ApiPaymentStatus;
  }): Observable<ApiPayment[]> {
    let params = new HttpParams();
    if (filters?.reservationId) {
      params = params.set('reservationId', filters.reservationId);
    }
    if (filters?.status) params = params.set('status', filters.status);
    return this.http.get<ApiPayment[]>(this.url(API_ENDPOINTS.payments), {
      params,
    });
  }

  createPayment(payload: ApiCreatePaymentPayload): Observable<ApiPayment> {
    return this.http.post<ApiPayment>(
      this.url(API_ENDPOINTS.payments),
      payload,
    );
  }

  markPaymentAsPaid(id: string, externalRef?: string): Observable<ApiPayment> {
    return this.http.patch<ApiPayment>(
      this.url(API_ENDPOINTS.payments, `${id}/pay`),
      externalRef ? { external_ref: externalRef } : {},
    );
  }

  // --- 9. Notifications ---
  getNotifications(
    userId?: string,
    unreadOnly?: boolean,
  ): Observable<ApiNotification[]> {
    let params = new HttpParams();
    if (userId) params = params.set('userId', userId);
    if (unreadOnly !== undefined) {
      params = params.set('unreadOnly', String(unreadOnly));
    }
    return this.http.get<ApiNotification[]>(
      this.url(API_ENDPOINTS.notifications),
      { params },
    );
  }

  markNotificationAsRead(id: string): Observable<ApiNotification> {
    return this.http.patch<ApiNotification>(
      this.url(API_ENDPOINTS.notifications, `${id}/read`),
      {},
    );
  }

  // --- 10. Open matches ---
  getOpenMatches(filters?: {
    disciplineId?: string;
    skillLevel?: ApiOpenMatchSkillLevel;
    status?: ApiOpenMatchStatus;
  }): Observable<ApiOpenMatch[]> {
    let params = new HttpParams();
    if (filters?.disciplineId) {
      params = params.set('disciplineId', filters.disciplineId);
    }
    if (filters?.skillLevel) {
      params = params.set('skillLevel', filters.skillLevel);
    }
    if (filters?.status) params = params.set('status', filters.status);
    return this.http.get<ApiOpenMatch[]>(this.url(API_ENDPOINTS.openMatches), {
      params,
    });
  }

  // --- 11. Open match participants ---
  getOpenMatchParticipants(
    matchId?: string,
    userId?: string,
  ): Observable<ApiOpenMatchParticipant[]> {
    let params = new HttpParams();
    if (matchId) params = params.set('matchId', matchId);
    if (userId) params = params.set('userId', userId);
    return this.http.get<ApiOpenMatchParticipant[]>(
      this.url(API_ENDPOINTS.openMatchParticipants),
      { params },
    );
  }

  joinOpenMatch(
    payload: ApiJoinOpenMatchPayload,
  ): Observable<ApiOpenMatchParticipant> {
    return this.http.post<ApiOpenMatchParticipant>(
      this.url(API_ENDPOINTS.openMatchParticipants),
      payload,
    );
  }

  leaveOpenMatch(matchId: string, userId: string): Observable<void> {
    return this.http.delete<void>(
      this.url(API_ENDPOINTS.openMatchParticipants, `${matchId}/${userId}`),
    );
  }

  // --- 12. Tournaments ---
  getTournaments(filters?: {
    disciplineId?: string;
    venueId?: string;
    status?: ApiTournamentStatus;
  }): Observable<ApiTournament[]> {
    let params = new HttpParams();
    if (filters?.disciplineId) {
      params = params.set('disciplineId', filters.disciplineId);
    }
    if (filters?.venueId) params = params.set('venueId', filters.venueId);
    if (filters?.status) params = params.set('status', filters.status);
    return this.http.get<ApiTournament[]>(this.url(API_ENDPOINTS.tournaments), {
      params,
    });
  }

  createTournament(
    payload: ApiCreateTournamentPayload,
  ): Observable<ApiTournament> {
    return this.http.post<ApiTournament>(
      this.url(API_ENDPOINTS.tournaments),
      payload,
    );
  }

  // --- 13. Tournament enrollments ---
  getTournamentEnrollments(
    tournamentId?: string,
    userId?: string,
  ): Observable<ApiTournamentEnrollment[]> {
    let params = new HttpParams();
    if (tournamentId) params = params.set('tournamentId', tournamentId);
    if (userId) params = params.set('userId', userId);
    return this.http.get<ApiTournamentEnrollment[]>(
      this.url(API_ENDPOINTS.tournamentEnrollments),
      { params },
    );
  }

  enrollInTournament(
    payload: ApiCreateTournamentEnrollmentPayload,
  ): Observable<ApiTournamentEnrollment> {
    return this.http.post<ApiTournamentEnrollment>(
      this.url(API_ENDPOINTS.tournamentEnrollments),
      payload,
    );
  }

  leaveTournament(tournamentId: string, userId: string): Observable<void> {
    return this.http.delete<void>(
      this.url(
        API_ENDPOINTS.tournamentEnrollments,
        `${tournamentId}/${userId}`,
      ),
    );
  }

  // --- 14. Demo seed (Faker catalog & map point bootstrap) ---
  bootstrapDemoData(
    payload: ApiDemoSeedRequest = {},
  ): Observable<ApiDemoSeedResult> {
    return this.http.post<ApiDemoSeedResult>(
      this.url(API_ENDPOINTS.demoSeed, 'bootstrap'),
      payload,
    );
  }

  bootstrapMapPoint(
    payload: ApiBootstrapPointPayload,
  ): Observable<ApiBootstrapPointResponse> {
    return this.http
      .post<ApiBootstrapPointResponse>(
        this.url(API_ENDPOINTS.demoSeed, 'point'),
        payload,
      )
      .pipe(
        map((res) => ({
          ...res,
          venue: {
            ...res.venue,
            name: formatClubDisplayName(res.venue.name),
          },
        })),
      );
  }
}
