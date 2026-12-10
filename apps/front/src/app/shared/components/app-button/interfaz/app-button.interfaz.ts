/**
 * Interfaz y tipos del componente <app-button>.
 * Define los contratos de entrada (inputs) y salida (outputs) para que
 * cualquier consumidor sepa exactamente qué datos recibe y emite el wrapper.
 */

/** Íconos SVG integrados cuando PrimeIcons no dispone del glifo */
export type AppButtonSvgIcon = '' | 'fingerprint';

/** Tipo nativo del botón HTML */
export type AppButtonType = 'button' | 'submit';

export interface AppButtonInputs {
  /** Texto visible del botón */
  label: string;
  /** Ícono de PrimeIcons (opcional) */
  icon?: string;
  /** Color de fondo */
  bgColor?: string;
  /** Color del texto */
  textColor?: string;
  /** Color del borde */
  borderColor?: string;
  /** Estado de carga (spinner) */
  loading?: boolean;
  /** Botón deshabilitado */
  disabled?: boolean;
  /** Tipo nativo del botón */
  buttonType?: AppButtonType;
  /** Expande el botón al 100% del contenedor */
  fullWidth?: boolean;
  /** Bordes tipo píldora (9999px) */
  rounded?: boolean;
  /** Resplandor suave en botones primarios */
  glow?: boolean;
  /** Color personalizado para el ícono */
  iconColor?: string;
  /** Ícono SVG integrado (ej. huella biométrica) */
  svgIcon?: AppButtonSvgIcon;
  /** Variante compacta para píldoras pequeñas (+ Nueva, Cancelar reserva) */
  compact?: boolean;
  /** Muestra un skeleton animado en lugar del botón */
  skeleton?: boolean;
}

export interface AppButtonOutputs {
  /** Emite true cuando el usuario hace clic en el botón */
  onClick: boolean;
  /** Emite el evento MouseEvent en cada clic */
  clicked: MouseEvent;
}

/** Variantes predefinidas del botón */
export type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
