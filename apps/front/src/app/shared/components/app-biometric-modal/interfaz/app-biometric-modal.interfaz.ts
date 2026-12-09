/**
 * Contratos del componente reutilizable <app-biometric-modal> (WebAuthn Huella / Face ID + confirmación SMTP).
 */
import type { ApiUser } from '../../../../core/api/interfaz/api.interfaz';

export type BiometricModalTab = 'login' | 'enroll';
export type BiometricEnrollStep = 'device' | 'confirm-email';

export interface AppBiometricModalInputs {
  /** Visibilidad bidireccional del modal */
  visible: boolean;
  /** Correo pre-cargado desde el formulario de autenticación */
  initialEmail?: string;
}

export interface BiometricAuthSuccessPayload {
  user: ApiUser;
  deviceName: string;
}

export interface AppBiometricModalOutputs {
  /** Emite el usuario autenticado por biometría y el nombre del dispositivo */
  authenticated: BiometricAuthSuccessPayload;
  /** Solicita alternar al flujo de código por correo (SMTP) con el correo actual */
  fallbackToEmailCode: string;
  /** Emite true al cerrar el modal */
  closed: boolean;
}

export interface BiometricBannerState {
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail: string;
  accentColor: string;
  icon: string;
}

export interface BiometricOperationResult {
  ok: boolean;
  banner: BiometricBannerState;
  authPayload?: BiometricAuthSuccessPayload;
  nextEnrollStep?: BiometricEnrollStep;
  switchToLoginTab?: boolean;
}
