import type { PatternDotNode } from '../interfaz/app-pattern-modal.interfaz';

export const APP_PATTERN_MODAL_CONFIG = {
  minDots: 4,
  maxDots: 9,
  maxAttempts: 3,
  viewBoxSize: 240,
  storageEmailKey: 'canchapp_biometric_email',
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
} as const;

export const APP_PATTERN_MODAL_NODES: readonly PatternDotNode[] = [
  { id: 1, row: 0, col: 0, x: 40, y: 40 },
  { id: 2, row: 0, col: 1, x: 120, y: 40 },
  { id: 3, row: 0, col: 2, x: 200, y: 40 },
  { id: 4, row: 1, col: 0, x: 40, y: 120 },
  { id: 5, row: 1, col: 1, x: 120, y: 120 },
  { id: 6, row: 1, col: 2, x: 200, y: 120 },
  { id: 7, row: 2, col: 0, x: 40, y: 200 },
  { id: 8, row: 2, col: 1, x: 120, y: 200 },
  { id: 9, row: 2, col: 2, x: 200, y: 200 },
] as const;

export const APP_PATTERN_MODAL_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  info: '#3B82F6',
  success: '#22C55E',
  warning: '#EAB308',
  error: '#EF4444',
} as const;

export const APP_PATTERN_MODAL_TEXTS = {
  registerTitle: 'Registrar patrón biométrico',
  registerSubtitle:
    'Dibuja o selecciona un patrón conectando al menos 4 puntos en la cuadrícula. Se guardará asociado a tu cuenta.',
  loginTitle: 'Ingreso con patrón biométrico',
  loginSubtitle:
    'Ingresa tu correo y dibuja el patrón de puntos que registraste (máximo 3 intentos).',
  closeAriaLabel: 'Cerrar modal de patrón biométrico',
  emailLabel: 'Correo electrónico de tu cuenta',
  emailPlaceholder: 'tu-correo@gmail.com',
  clearButton: 'Limpiar patrón',
  saveButton: 'Guardar patrón biométrico',
  verifyButton: 'Verificar patrón e ingresar',
  verifyingButton: 'Verificando patrón...',
  fallbackButton: 'Validar con código por correo (SMTP)',
} as const;

export const APP_PATTERN_MODAL_ERRORS: Record<string, string> = {
  required: 'Ingresa tu correo electrónico',
  email: 'Ingresa un correo electrónico válido',
  pattern: 'Ingresa un correo electrónico válido',
};
