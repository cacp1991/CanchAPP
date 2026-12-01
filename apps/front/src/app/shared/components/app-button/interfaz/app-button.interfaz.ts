/**
 * Interfaz y tipos del componente <app-button>.
 * Define los contratos de entrada (inputs) y salida (outputs) para que
 * cualquier consumidor sepa exactamente qué datos recibe y emite el wrapper.
 */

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
}

export interface AppButtonOutputs {
  /** Emite true cuando el usuario hace clic en el botón */
  onClick: boolean;
}

/** Variantes predefinidas del botón */
export type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
