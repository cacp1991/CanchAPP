import type { BiometricModalTab } from '../interfaz/app-biometric-modal.interfaz';

export const APP_BIOMETRIC_MODAL_CONFIG = {
  maxAttempts: 3,
  storageEmailKey: 'canchapp_biometric_email',
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  otpCodePattern: /^\d{6}$/,
} as const;

export const APP_BIOMETRIC_MODAL_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  info: '#3B82F6',
  success: '#22C55E',
  warning: '#EAB308',
  error: '#EF4444',
} as const;

export const APP_BIOMETRIC_MODAL_TABS: Array<{
  label: string;
  value: BiometricModalTab;
}> = [
  { label: 'Huella / Face', value: 'login' },
  { label: 'Activar dispositivo', value: 'enroll' },
];

export const APP_BIOMETRIC_MODAL_TEXTS = {
  title: 'Acceso biométrico (Huella / Face ID)',
  subtitle:
    'Valida tu identidad con el sensor de tu dispositivo o usa un código de verificación enviado a tu correo.',
  closeAriaLabel: 'Cerrar lector biométrico',
  emailLabel: 'Correo electrónico de tu cuenta',
  emailPlaceholder: 'tu-correo@gmail.com',
  deviceNameLabel: 'Nombre del dispositivo (opcional)',
  deviceNamePlaceholder: 'Ej. Mi portátil o celular',
  otpLabel: 'Código de confirmación enviado a tu correo (6 dígitos)',
  otpPlaceholder: '000000',
  verifyButton: 'Verificar huella o Face ID',
  verifyingButton: 'Esperando lectura biométrica...',
  enrollButton: 'Registrar huella o Face ID',
  enrollingButton: 'Activando sensor...',
  confirmOtpButton: 'Confirmar y activar biometría',
  confirmingOtpButton: 'Confirmando código...',
  restartEnrollButton: 'Volver a registrar otro dispositivo',
  fallbackButton: 'Validar con código por correo (SMTP)',
} as const;

export const APP_BIOMETRIC_MODAL_ERRORS: Record<
  string,
  Record<string, string>
> = {
  email: {
    required: 'Ingresa tu correo electrónico',
    email: 'Ingresa un correo electrónico válido',
    pattern: 'Ingresa un correo electrónico válido',
  },
  code: {
    required: 'Ingresa el código de 6 dígitos',
    pattern: 'El código debe contener exactamente 6 dígitos',
  },
};
