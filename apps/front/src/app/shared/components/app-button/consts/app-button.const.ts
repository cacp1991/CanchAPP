import type {
  AppButtonInputs,
  AppButtonVariant,
} from '../interfaz/app-button.interfaz';

/**
 * Valores por defecto y constantes del componente <app-button>.
 * Centraliza aquí cualquier valor mágico para facilitar el mantenimiento
 * y el cambio de tema sin tocar el componente.
 */

export const APP_BUTTON_DEFAULTS: Required<AppButtonInputs> = {
  label: '',
  icon: '',
  bgColor: '#A3E635',
  textColor: '#0B0F17',
  borderColor: '',
  loading: false,
  disabled: false,
  buttonType: 'button',
  fullWidth: false,
  rounded: false,
  glow: false,
  iconColor: '',
  svgIcon: '',
  compact: false,
  skeleton: false,
};

/** Mapeo de variantes a colores (según tokens del documento de especificación) */
export const APP_BUTTON_VARIANTS: Record<
  AppButtonVariant,
  { bg: string; text: string }
> = {
  primary: { bg: '#A3E635', text: '#0B0F17' },
  secondary: { bg: '#151C2C', text: '#F8FAFC' },
  danger: { bg: '#EF4444', text: '#FFFFFF' },
  ghost: { bg: 'transparent', text: '#94A3B8' },
};
