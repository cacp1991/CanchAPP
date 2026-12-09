import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';

export type ApiUserRole = 'deportista' | 'admin';
export type ApiAuthProvider = 'email' | 'google';
export type ApiReservationStatus =
  'Confirmada' | 'Pendiente de pago' | 'Cancelada';
export type ApiPaymentStatus =
  'Pendiente' | 'Pagado' | 'Vencido' | 'Reembolsado';
export type ApiNotificationCategory =
  'reserva_confirmada' | 'pago_pendiente' | 'promocion' | 'recordatorio_torneo';
export type ApiNotificationSeverity = 'success' | 'warning' | 'info';
export type ApiOpenMatchSkillLevel = 'Recreativo' | 'Intermedio' | 'Avanzado';
export type ApiOpenMatchStatus = 'Abierto' | 'Completo' | 'Cancelado';
export type ApiTournamentStatus = 'Abierto' | 'Cerrado' | 'Finalizado';

export interface ApiUser {
  id: string;
  full_name: string;
  email: string;
  password_hash: string | null;
  role: ApiUserRole;
  auth_provider: ApiAuthProvider;
  google_sub: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiLoginPayload {
  email: string;
  password: string;
}

export type ApiEmailCodePurpose = 'login' | 'register';

export interface ApiGoogleCodeRequestPayload {
  email: string;
  full_name?: string;
  purpose?: ApiEmailCodePurpose;
}

export interface ApiGoogleCodeRequestResponse {
  sent: boolean;
  email: string;
  expiresInMinutes: number;
  message: string;
  devCode?: string;
}

export interface ApiGoogleCodeVerifyPayload {
  email: string;
  code: string;
  full_name?: string;
  purpose?: ApiEmailCodePurpose;
  password?: string;
  role?: ApiUserRole;
  google_sub?: string;
}

export interface ApiGoogleCodeVerifyResponse {
  user: ApiUser;
  isNewUser: boolean;
}

export interface ApiGoogleOAuthConfig {
  enabled: boolean;
  clientId: string | null;
}

export interface ApiGoogleOAuthLoginPayload {
  credential: string;
}

export interface ApiGoogleOAuthProfile {
  sub: string;
  email: string;
  fullName: string;
}

export interface ApiCreateUserPayload {
  full_name: string;
  email: string;
  password?: string;
  password_hash?: string | null;
  role?: ApiUserRole;
  auth_provider?: ApiAuthProvider;
  google_sub?: string | null;
}

export interface ApiUpdateUserPayload {
  full_name?: string;
  email?: string;
  password?: string;
  role?: ApiUserRole;
  auth_provider?: ApiAuthProvider;
  google_sub?: string | null;
  failed_login_attempts?: number;
  locked_until?: string | null;
}

export interface ApiUserBiometricDevice {
  id: string;
  user_id: string;
  device_fingerprint: string;
  public_key: string;
  enabled: boolean;
  failed_attempts: number;
  last_verified_at: string | null;
  created_at: string;
}

export interface ApiCreateBiometricDevicePayload {
  user_id: string;
  device_fingerprint: string;
  public_key: string;
  enabled?: boolean;
}

export interface ApiWebAuthnRegisterOptionsResponse {
  options: PublicKeyCredentialCreationOptionsJSON;
  user: {
    id: string;
    email: string;
    full_name: string;
  };
}

export interface ApiWebAuthnRegisterVerifyPayload {
  email: string;
  device_name?: string;
  response: RegistrationResponseJSON;
}

export interface ApiWebAuthnRegisterVerifyResponse {
  status: 'pending_email';
  deviceId: string;
  deviceName: string;
  email: string;
  expiresInMinutes: number;
  message: string;
  devCode?: string;
}

export interface ApiWebAuthnConfirmEmailResponse {
  activated: boolean;
  deviceId: string;
  deviceName: string;
  email: string;
  message: string;
}

export interface ApiWebAuthnLoginOptionsResponse {
  options: PublicKeyCredentialRequestOptionsJSON;
  deviceCount: number;
}

export interface ApiWebAuthnLoginVerifyPayload {
  email: string;
  response: AuthenticationResponseJSON;
}

export interface ApiWebAuthnLoginVerifyResponse {
  user: ApiUser;
  device: {
    id: string;
    deviceName: string;
    lastVerifiedAt: string;
  };
}

export interface ApiWebAuthnFailResponse {
  failedAttempts: number;
  remainingAttempts: number;
  blocked: boolean;
}

export interface ApiRegisterBiometricPatternPayload {
  user_id?: string;
  email?: string;
  pattern: string;
  device_name?: string;
}

export interface ApiRegisterBiometricPatternResponse {
  id: string;
  user_id: string;
  deviceName: string;
  dotsCount: number;
  enabled: boolean;
  message: string;
}

export interface ApiVerifyBiometricPatternPayload {
  email: string;
  pattern: string;
}

export interface ApiPasswordResetToken {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface ApiCreatePasswordResetTokenPayload {
  user_id: string;
  token_hash: string;
  expires_at?: string;
}

export interface ApiRequestPasswordResetPayload {
  email: string;
  redirectBaseUrl?: string;
}

export interface ApiRequestPasswordResetResponse {
  sent: boolean;
  message: string;
}

export interface ApiValidatePasswordResetTokenResponse {
  valid: boolean;
  reason?: 'missing' | 'invalid' | 'used' | 'expired';
}

export interface ApiResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ApiResetPasswordResponse {
  ok: boolean;
  message: string;
}

export interface ApiDiscipline {
  id: string;
  slug: string;
  name: string;
  icon: string;
  image_url: string;
  display_order: number;
  is_active: boolean;
}

export type ApiTerritoryType =
  'ciudad' | 'municipio' | 'vereda' | 'corregimiento' | 'urbano';

export interface ApiVenue {
  id: string;
  admin_user_id: string;
  name: string;
  neighborhood: string;
  city: string;
  department?: string | null;
  territory_type?: ApiTerritoryType | string;
  address: string;
  latitude: number | string;
  longitude: number | string;
  distance_km?: number;
  is_mock_data?: boolean;
  created_at: string;
}

export interface ApiCreateVenuePayload {
  admin_user_id: string;
  name: string;
  neighborhood: string;
  city: string;
  department?: string | null;
  territory_type?: ApiTerritoryType | string;
  address: string;
  latitude: number;
  longitude: number;
  is_mock_data?: boolean;
}

export interface ApiVenueMapCourt {
  id: string;
  name: string;
  discipline_id: string;
  hourly_rate_cop: number;
  open_time: string;
  close_time: string;
}

export interface ApiVenueMapItem extends ApiVenue {
  courts_count: number;
  min_hourly_rate_cop: number | null;
  courts: ApiVenueMapCourt[];
}

export interface ApiMapConfig {
  mapbox_access_token: string;
  configured: boolean;
}

export interface ApiCreateVenueWithCourtPayload {
  admin_user_id: string;
  venue_name: string;
  neighborhood: string;
  city: string;
  department?: string | null;
  territory_type?: ApiTerritoryType | string;
  address: string;
  latitude: number;
  longitude: number;
  is_mock_data?: boolean;
  discipline_id: string;
  court_name: string;
  open_time: string;
  close_time: string;
  hourly_rate_cop: number;
}

export interface ApiCreateVenueWithCourtResponse {
  venue: ApiVenue;
  court: ApiCourt;
}

export interface ApiUserLocation {
  id: string;
  user_id: string;
  label: string;
  territory_type: ApiTerritoryType | string;
  city: string;
  neighborhood: string | null;
  latitude: number | string;
  longitude: number | string;
  is_default: boolean;
  created_at: string;
}

export interface ApiCreateUserLocationPayload {
  user_id: string;
  label: string;
  territory_type?: ApiTerritoryType | string;
  city: string;
  neighborhood?: string | null;
  latitude: number;
  longitude: number;
  is_default?: boolean;
}

export interface ApiCourt {
  id: string;
  venue_id: string;
  discipline_id: string;
  name: string;
  open_time: string;
  close_time: string;
  hourly_rate_cop: number | string;
  is_active: boolean;
  created_at: string;
}

export interface ApiCreateCourtPayload {
  venue_id: string;
  discipline_id: string;
  name: string;
  open_time: string;
  close_time: string;
  hourly_rate_cop: number;
  is_active?: boolean;
}

export interface ApiReservation {
  id: string;
  code: string;
  user_id: string;
  court_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  total_cop: number | string;
  status: ApiReservationStatus;
  cancelled_at: string | null;
  created_at: string;
}

export interface ApiCreateReservationPayload {
  code?: string;
  user_id: string;
  court_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  total_cop: number;
  status?: ApiReservationStatus;
}

export interface ApiPayment {
  id: string;
  reservation_id: string;
  amount_cop: number | string;
  status: ApiPaymentStatus;
  method: string | null;
  due_at: string | null;
  paid_at: string | null;
  external_ref: string | null;
}

export interface ApiCreatePaymentPayload {
  reservation_id: string;
  amount_cop: number;
  status?: ApiPaymentStatus;
  method?: string | null;
  due_at?: string | null;
  external_ref?: string | null;
}

export interface ApiNotification {
  id: string;
  user_id: string;
  category: ApiNotificationCategory;
  severity: ApiNotificationSeverity;
  title: string;
  detail: string;
  reservation_id: string | null;
  tournament_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ApiOpenMatch {
  id: string;
  creator_user_id: string;
  court_id: string;
  discipline_id: string;
  starts_at: string;
  skill_level: ApiOpenMatchSkillLevel;
  max_players: number;
  slots_remaining: number;
  status: ApiOpenMatchStatus;
  image_url: string | null;
  created_at: string;
}

export interface ApiOpenMatchParticipant {
  match_id: string;
  user_id: string;
  joined_at: string;
}

export interface ApiJoinOpenMatchPayload {
  match_id: string;
  user_id: string;
}

export interface ApiTournament {
  id: string;
  created_by_admin_id: string;
  venue_id: string;
  discipline_id: string;
  name: string;
  event_date: string;
  prize_cop: number | string;
  max_slots: number;
  slots_remaining: number;
  status: ApiTournamentStatus;
  image_url: string | null;
  created_at: string;
}

export interface ApiCreateTournamentPayload {
  created_by_admin_id: string;
  venue_id: string;
  discipline_id: string;
  name: string;
  event_date: string;
  prize_cop: number;
  max_slots: number;
  slots_remaining?: number;
  status?: ApiTournamentStatus;
  image_url?: string | null;
}

export interface ApiTournamentEnrollment {
  tournament_id: string;
  user_id: string;
  team_name: string | null;
  enrolled_at: string;
}

export interface ApiCreateTournamentEnrollmentPayload {
  tournament_id: string;
  user_id: string;
  team_name?: string | null;
}

export interface ApiDemoSeedRequest {
  forceMore?: boolean;
  centersCount?: number;
}

export interface ApiDemoSeedResult {
  seeded: boolean;
  disciplines: number;
  venues: number;
  courts: number;
  openMatches: number;
  tournaments: number;
  reservations: number;
}

export interface ApiBootstrapPointPayload {
  lat: number;
  lng: number;
  discipline_slug?: string;
  user_id?: string;
  city?: string;
  neighborhood?: string;
  territory_type?: string;
}

export interface ApiBootstrapPointResponse {
  venue: ApiVenue;
  court: ApiCourt;
  discipline: ApiDiscipline;
  openMatch: ApiOpenMatch;
  tournament: ApiTournament;
  reservation: ApiReservation;
}
