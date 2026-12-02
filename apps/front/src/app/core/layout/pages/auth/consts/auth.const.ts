import type {
  AuthModalState,
  AuthTab,
  AuthUser,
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
  success: '#22C55E',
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
} as const;

export const AUTH_ERROR_MAPS = {
  fullName: {
    required: 'Este campo es obligatorio',
    pattern: 'El nombre admite solo letras y espacios, entre 3 y 60 caracteres',
  },
  email: {
    required: 'Este campo es obligatorio',
    email: 'Ingresa un correo electrónico válido',
    pattern: 'Ingresa un correo electrónico válido',
    duplicateEmail:
      'Este correo ya está registrado. Inicia sesión o recupera tu contraseña',
  },
  password: {
    required: 'Este campo es obligatorio',
    pattern:
      'La contraseña debe tener entre 8 y 16 caracteres, con letras y números',
  },
  confirmPassword: {
    required: 'Este campo es obligatorio',
    passwordMismatch: 'Las contraseñas no coinciden',
  },
} as const;

export const AUTH_MESSAGES = {
  registerSuccessTitle: '¡Cuenta creada con éxito!',
  registerSuccessDetail:
    'Bienvenido a CanchApp. Tu perfil ya está listo para reservar.',
  loginSuccessTitle: 'Ingreso exitoso',
  loginSuccessDetail: 'Sesión iniciada correctamente.',
  loginInvalidTitle: 'Correo o contraseña incorrectos',
  lockoutTitle: 'Acceso temporalmente bloqueado',
  googleSuccessTitle: 'Ingreso con Google completado',
  googleSuccessDetail: 'Perfil federado sincronizado sin duplicados.',
  googleCancelledTitle: 'No se completó el ingreso con Google',
  googleCancelledDetail: 'Puedes intentarlo de nuevo o ingresar con tu correo.',
  biometricSuccessTitle: 'Ingreso biométrico verificado',
  biometricSuccessDetail: 'Identidad confirmada correctamente.',
  biometricFailedTitle: 'No se pudo verificar tu biometría',
  biometricBlockedTitle: 'Biometría bloqueada temporalmente',
  biometricBlockedDetail:
    'Superaste los 3 intentos permitidos. Usa tu correo y contraseña.',
  recoveryTitle: 'Revisa tu correo',
  recoveryDetail: 'Te enviamos un enlace para restablecer tu contraseña',
  guestTitle: 'Modo visitante activo',
  guestDetail:
    'Explora canchas y disciplinas sin cuenta. Para reservar deberás iniciar sesión.',
} as const;

export const AUTH_LABELS = {
  googleButton: 'Continuar con Google',
  divider: 'o con tu correo',
  emailPlaceholder: 'Correo electrónico',
  passwordPlaceholder: 'Contraseña',
  fullNamePlaceholder: 'Nombre completo',
  registerPasswordPlaceholder: 'Contraseña (8-16 caracteres)',
  confirmPasswordPlaceholder: 'Confirmar contraseña',
  roleLabel: 'Tipo de cuenta',
  forgotPassword: '¿Olvidaste tu contraseña?',
  simulateError: 'Probar error (CA-02.4)',
  loginButton: 'Ingresar',
  registerButton: 'Registrarse',
  biometricButton: 'Ingreso rápido con biometría',
  guestLink: 'Explorar sin cuenta',
} as const;

export const AUTH_DEMO_USERS: AuthUser[] = [
  {
    id: 'demo-1',
    fullName: 'Deportista Demo',
    email: 'deportista@canchapp.com',
    password: 'CanchApp1',
    role: 'deportista',
    provider: 'email',
  },
];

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
      'Selecciona tu cuenta de Google (deportista.google@gmail.com) para ingresar sin duplicar tu perfil.',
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
    cancelLabel: 'Simular fallo',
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
