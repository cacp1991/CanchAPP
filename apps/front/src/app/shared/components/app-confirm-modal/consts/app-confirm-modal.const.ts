import type {
  AppConfirmModalInputs,
  AppConfirmModalSeverity,
} from '../interfaz/app-confirm-modal.interfaz';

/**
 * Valores por defecto y constantes del componente <app-confirm-modal>.
 */

export const APP_CONFIRM_MODAL_DEFAULTS: Required<
  Omit<AppConfirmModalInputs, 'visible' | 'title' | 'message'>
> = {
  icon: 'pi pi-question-circle',
  accentColor: '#A3E635',
  confirmLabel: 'Sí, confirmar',
  cancelLabel: 'Cancelar',
};

/** Textos predeterminados por tipo de modal */
export const APP_CONFIRM_MODAL_PRESETS: Record<
  AppConfirmModalSeverity,
  { title: string; confirmLabel: string; cancelLabel: string }
> = {
  gps: {
    title: 'Permiso de ubicación',
    confirmLabel: 'Permitir',
    cancelLabel: 'No permitir',
  },
  cancellation: {
    title: '¿Seguro que quieres cancelar esta reserva?',
    confirmLabel: 'Sí, cancelar reserva',
    cancelLabel: 'Conservar',
  },
  biometric: {
    title: 'Escaneo biométrico',
    confirmLabel: 'Aceptar',
    cancelLabel: 'Cancelar',
  },
  visitor: {
    title: 'Aviso a visitantes',
    confirmLabel: 'Entendido',
    cancelLabel: 'Cerrar',
  },
};
