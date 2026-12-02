/**
 * Contratos TypeScript de la página Recuperar contraseña (HU-05).
 */

export interface RecoveryBannerState {
  title: string;
  detail: string;
  accentColor: string;
  bgColor: string;
  icon: string;
  actionLabel?: string;
}

export interface RecoveryTokenState {
  token: string;
  email: string;
  issuedAt: number;
  expiresAt: number;
}

export interface RecoveryActionResult {
  ok: boolean;
  banner: RecoveryBannerState;
}
