/**
 * Contratos TypeScript de la página de autenticación (HU-01 a HU-06).
 */

export type AuthTab = 'login' | 'register';

export type GoogleAuthStep = 'email' | 'code';

export type GoogleOtpMode = 'login' | 'register-form' | 'register-smtp';

export type UserRole = 'deportista' | 'admin';

export type AuthBannerType = 'error' | 'success' | 'warning' | 'info';

export interface AuthBannerState {
  type: AuthBannerType;
  title: string;
  detail: string;
  accentColor: string;
  icon: string;
}

export type AuthModalKind = 'biometric' | 'google' | 'recovery' | null;

export interface AuthModalState {
  visible: boolean;
  kind: AuthModalKind;
  title: string;
  message: string;
  icon: string;
  accentColor: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  provider: 'email' | 'google';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  googleSub?: string;
}

export interface GooglePrefillProfile {
  sub: string;
  email: string;
  fullName: string;
}

export interface GooglePrefillResult {
  ok: boolean;
  profile?: GooglePrefillProfile;
  banner: AuthBannerState;
}

export interface AuthOperationResult {
  ok: boolean;
  banner: AuthBannerState;
  user?: Omit<AuthUser, 'password'>;
}
