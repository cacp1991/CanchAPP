/**
 * Interfaz y tipos del componente <app-confirm-modal>.
 * Wrapper de p-dialog para modales GPS, cancelación y biometría.
 */

export interface AppConfirmModalInputs {
  /** Visibilidad del modal */
  visible: boolean;
  /** Título del modal */
  title: string;
  /** Mensaje a mostrar */
  message: string;
  /** Ícono de PrimeIcons */
  icon?: string;
  /** Color de acento */
  accentColor?: string;
  /** Etiqueta del botón de confirmar */
  confirmLabel?: string;
  /** Etiqueta del botón de cancelar */
  cancelLabel?: string;
}

export interface AppConfirmModalOutputs {
  /** Emite true al confirmar, false al cancelar */
  confirmed: boolean;
  /** Emite true al cerrar el modal */
  closed: boolean;
}

export type AppConfirmModalSeverity =
  'gps' | 'cancellation' | 'biometric' | 'visitor';
