/**
 * Interfaz y tipos del componente <app-status-banner>.
 * Wrapper de p-message / p-tag para alertas y notificaciones.
 */

export interface AppStatusBannerInputs {
  /** Título de la alerta */
  title: string;
  /** Detalle o mensaje secundario */
  detail: string;
  /** Ícono de PrimeIcons */
  icon?: string;
  /** Color de acento del borde / ícono */
  accentColor: string;
  /** Color de fondo del banner */
  bgColor?: string;
  /** Marca de tiempo (ej. "Hace 5 min") */
  timestamp?: string;
  /** Etiqueta de acción opcional a la derecha */
  actionLabel?: string;
}

export interface AppStatusBannerOutputs {
  /** Emite true cuando el usuario cierra el banner */
  onClose: boolean;
  /** Emite cuando se pulsa la acción opcional */
  actionClicked: void;
}

export type AppStatusBannerSeverity = 'success' | 'warn' | 'error' | 'info';
