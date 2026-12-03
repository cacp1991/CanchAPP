/**
 * Constantes, reglas de validación, TTL de token (30 min) y textos exactos
 * para la página Recuperar contraseña (HU-05: CA-05.1 a CA-05.6).
 */

export const RECOVERY_TOKEN_TTL_MINUTES = 30;

export const RECOVERY_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  password: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,16}$/,
} as const;

export const RECOVERY_TEXTS = {
  brandPrefix: 'Canch',
  brandHighlight: 'App',
  backToLogin: 'Volver a Ingresar',
  pageTitle: 'Recuperar contraseña',
  subtitle: 'HU-05 · Restablecimiento seguro por correo',
  step1Heading: 'PASO 1 · SOLICITAR ENLACE',
  tokenBadge: 'Vence a los 30 minutos (CA-05.5)',
  step1Description:
    'Ingresa el correo asociado a tu cuenta. Te enviaremos un enlace temporal para restablecer tu clave.',
  emailPlaceholder: 'cristian.calderon@ibero.edu.co',
  sendLinkButton: 'Enviar enlace',
  neutralTitle: '«Te enviamos un enlace para restablecer tu contraseña»',
  neutralDetail:
    'Por seguridad y privacidad, este mensaje es idéntico aunque el correo no exista en la base de datos (CA-05.3).',
  step2Heading: 'PASO 2 · CREAR NUEVA CONTRASEÑA (CA-05.4)',
  newPasswordLabel: 'Nueva contraseña (8 a 16 caracteres alfanuméricos)',
  confirmPasswordLabel: 'Confirmar nueva contraseña',
  passwordPlaceholder: '••••••••••••',
  updatedTitle: '«Contraseña actualizada» (CA-05.6)',
  goToLoginAction: 'Ir a Ingresar',
  savePasswordButton: 'Guardar nueva contraseña',
  expiredTokenTitle: 'Enlace expirado (CA-05.5)',
  expiredTokenDetail:
    'El token temporal de 30 minutos venció. Solicita un nuevo enlace en el Paso 1.',
  invalidPasswordTitle: 'Contraseña inválida (CA-05.4)',
  invalidPasswordDetail:
    'Debe tener entre 8 y 16 caracteres alfanuméricos, con letras y números.',
} as const;

export const RECOVERY_ERROR_MAPS = {
  email: {
    required: 'Este campo es obligatorio',
    email: 'Ingresa un correo electrónico válido',
    pattern: 'Ingresa un correo electrónico válido',
  },
  newPassword: {
    required: 'Este campo es obligatorio',
    pattern:
      'La contraseña debe tener entre 8 y 16 caracteres, con letras y números',
  },
  confirmPassword: {
    required: 'Este campo es obligatorio',
    passwordMismatch: 'Las contraseñas no coinciden',
  },
} as const;

export const RECOVERY_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warningAccent: '#EAB308',
  warningBg: 'rgba(234, 179, 8, 0.14)',
  errorAccent: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.12)',
} as const;
