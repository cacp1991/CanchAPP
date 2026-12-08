import type {
  AuthModalState,
  AuthTab,
  UserRole,
} from '../interfaz/auth.interfaz';

/**
 * Constantes, textos exactos (CA-01 a CA-06), patrones de validación y tokens
 * visuales para la página de autenticación.
 */

export const AUTH_BRAND = {
  prefix: 'Canch',
  highlight: 'App',
  tagline: 'Reserva. Juega. Repite.',
  heroImage: '/assets/images/auth-hero.png',
  highlights: ['10 disciplinas', 'Reservas al instante', 'Partidos y torneos'],
} as const;

export const AUTH_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  slateText: '#0F172A',
  biometricBg: '#192336',
  biometricText: '#F8FAFC',
  biometricBorder: '#2A354D',
  error: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.14)',
  success: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warning: '#EAB308',
  info: '#3B82F6',
} as const;

export const AUTH_TABS: Array<{ label: string; value: AuthTab }> = [
  { label: 'Ingresar', value: 'login' },
  { label: 'Registrarse', value: 'register' },
];

export const AUTH_ROLES: Array<{ label: string; value: UserRole }> = [
  { label: 'Deportista', value: 'deportista' },
  { label: 'Administrador', value: 'admin' },
];

export const AUTH_LIMITS = {
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
  maxBiometricAttempts: 3,
} as const;

export const AUTH_PATTERNS = {
  fullName: /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{3,60}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  password: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,16}$/,
  googleCode: /^\d{6}$/,
} as const;

export const AUTH_ERROR_MAPS = {
  fullName: {
    required: 'Este campo es obligatorio',
    pattern:
      '• El nombre admite solo letras y espacios, entre 3 y 60 caracteres. (CA-01.2)',
  },
  email: {
    required: 'Este campo es obligatorio',
    email: '• Ingresa un correo electrónico válido (CA-01.3)',
    pattern: '• Ingresa un correo electrónico válido (CA-01.3)',
    duplicateEmail:
      '• Este correo ya está registrado. Inicia sesión o recupera tu contraseña (CA-01.6)',
  },
  password: {
    required: 'Este campo es obligatorio',
    pattern:
      '• La contraseña debe tener entre 8 y 16 caracteres, con letras y números (CA-01.4)',
  },
  confirmPassword: {
    required: 'Este campo es obligatorio',
    passwordMismatch: '• Las contraseñas no coinciden (CA-01.5)',
  },
  googleCode: {
    required: 'Este campo es obligatorio',
    pattern: '• Ingresa el código numérico de 6 dígitos enviado a tu correo',
  },
} as const;

export const AUTH_MESSAGES = {
  registerSuccessTitle: 'Registrado exitosamente',
  registerSuccessDetail:
    'Tu cuenta fue verificada y guardada en la base de datos. Ya puedes iniciar sesión.',
  googlePrefillSuccessTitle: 'Datos cargados desde Google',
  googlePrefillSuccessDetail:
    'Nombre y correo completados. Ingresa tu contraseña para finalizar el registro.',
  loginSuccessTitle: 'Ingreso exitoso',
  loginSuccessDetail: 'Sesión iniciada correctamente.',
  loginInvalidTitle: 'Correo o contraseña incorrectos',
  lockoutTitle: 'Acceso temporalmente bloqueado',
  googleSuccessTitle: 'Ingreso con Google completado',
  googleSuccessDetail: 'Perfil federado sincronizado sin duplicados.',
  googleCancelledTitle: 'No se completó el ingreso con Google',
  googleCancelledDetail: 'Puedes intentarlo de nuevo o ingresar con tu correo.',
  googleMissingEmailTitle: 'Ingresa tu correo primero',
  googleMissingEmailDetail:
    'Escribe un correo electrónico válido para enviar el código de verificación.',
  googleCodeSentTitle: 'Código de verificación enviado',
  googleNotRegisteredTitle: 'Debes registrarte primero',
  googleCodeInvalidTitle: 'No se pudo verificar el código',
  googleSmtpErrorTitle: 'No fue posible enviar el código',
  googleOAuthErrorTitle: 'No se pudo autenticar con Google',
  biometricSuccessTitle: 'Ingreso biométrico verificado',
  biometricSuccessDetail: 'Identidad confirmada correctamente.',
  biometricMissingDeviceTitle: 'Biometría no configurada',
  biometricMissingDeviceDetail:
    'Ingresa tu correo electrónico asociado a un dispositivo biométrico registrado en la base de datos.',
  biometricFailedTitle: 'No se pudo verificar tu biometría',
  biometricBlockedTitle: 'Biometría bloqueada temporalmente',
  biometricBlockedDetail:
    'Superaste los 3 intentos permitidos. Usa tu correo y contraseña.',
  recoveryTitle: 'Revisa tu correo',
  recoveryDetail: 'Te enviamos un enlace para restablecer tu contraseña',
  guestTitle: 'Modo visitante activo',
  guestDetail:
    'Explora canchas y disciplinas sin cuenta. Para reservar deberás iniciar sesión.',
  connectionErrorTitle: 'No fue posible conectar con el servidor',
  connectionErrorDetail:
    'Verifica que el backend esté en ejecución y accesible vía /api.',
} as const;

export const AUTH_LABELS = {
  googleButton: 'Continuar con Google',
  divider: 'o con tu correo',
  emailPlaceholder: 'Correo electrónico',
  passwordPlaceholder: 'Contraseña',
  fullNamePlaceholder: 'Nombre completo',
  registerPasswordPlaceholder: 'Contraseña (8-16 caracteres)',
  confirmPasswordPlaceholder: 'Confirmar contraseña',
  registerBiometricPlaceholder: 'Registrar datos biométricos',
  roleLabel: 'Tipo de cuenta',
  forgotPassword: '¿Olvidaste tu contraseña?',
  simulateError: 'Probar error (CA-02.4)',
  loginButton: 'Ingresar',
  registerButton: 'Registrarse',
  biometricButton: 'Ingreso rápido con biometría',
  guestLink: 'Explorar sin cuenta',
  registerHeader: 'Crea tu cuenta deportiva (HU-01)',
  viewValidations: 'Validar campos',
  requiredBannerTitle: 'CA-01.1: Este campo es obligatorio',
  duplicateEmailHint:
    '• Este correo ya está registrado. Inicia sesión o recupera tu contraseña (CA-01.6)',
  googleOverlayTitle: 'Continuar con Google',
  googleOverlaySubtitle:
    'Enviaremos un código de 6 dígitos a tu correo para registrarte o iniciar sesión sin duplicados.',
  registerOtpOverlayTitle: 'Verifica tu registro',
  registerOtpOverlaySubtitle:
    'Ingresa el código de 6 dígitos enviado a tu correo electrónico para completar tu registro.',
  loginOtpOverlayTitle: 'Iniciar sesión con código por correo',
  loginOtpOverlaySubtitle:
    'Ingresa tu correo registrado para recibir un código de 6 dígitos y acceder a CanchApp.',
  registerOtpConfirmButton: 'OK — Confirmar registro',
  loginOtpConfirmButton: 'OK — Ingresar a explorar',
  googleEmailLabel: 'Correo de Google',
  googleNameLabel: 'Nombre completo (opcional)',
  googleNamePlaceholder: 'Ej. Laura Gómez',
  googleCodeLabel: 'Código de verificación (6 dígitos)',
  googleCodePlaceholder: '000000',
  googleSendCodeButton: 'Enviar código de 6 dígitos',
  googleSendingButton: 'Enviando código...',
  googleVerifyCodeButton: 'Verificar e ingresar',
  googleVerifyingButton: 'Verificando...',
  googleResendCodeButton: 'Reenviar código',
  googleChangeEmailButton: 'Cambiar correo',
  googleCloseAriaLabel: 'Cerrar acceso con Google',
  googleSmtpFallbackLink: 'Ingresar con código por correo (SMTP)',
} as const;

export const AUTH_MODAL_DEFAULTS: AuthModalState = {
  visible: false,
  kind: null,
  title: '',
  message: '',
  icon: 'pi pi-info-circle',
  accentColor: AUTH_COLORS.lime,
  confirmLabel: 'Confirmar',
  cancelLabel: 'Cancelar',
};

export const AUTH_MODAL_PRESETS: Record<
  Exclude<AuthModalState['kind'], null>,
  Omit<AuthModalState, 'visible'>
> = {
  google: {
    kind: 'google',
    title: 'Continuar con Google',
    message:
      'Sincroniza tu cuenta con Google usando el correo ingresado para evitar perfiles duplicados.',
    icon: 'pi pi-google',
    accentColor: AUTH_COLORS.info,
    confirmLabel: 'Autorizar cuenta',
    cancelLabel: 'Cancelar',
  },
  biometric: {
    kind: 'biometric',
    title: 'Lector biométrico',
    message:
      'Confirma tu huella digital o reconocimiento facial para un ingreso rápido (máximo 3 intentos).',
    icon: 'pi pi-shield',
    accentColor: AUTH_COLORS.lime,
    confirmLabel: 'Verificar huella',
    cancelLabel: 'Cancelar',
  },
  recovery: {
    kind: 'recovery',
    title: '¿Olvidaste tu contraseña?',
    message:
      'Enviaremos un enlace temporal válido por 30 minutos a tu correo registrado para restablecer tu acceso.',
    icon: 'pi pi-key',
    accentColor: AUTH_COLORS.lime,
    confirmLabel: 'Enviar enlace',
    cancelLabel: 'Volver',
  },
};
