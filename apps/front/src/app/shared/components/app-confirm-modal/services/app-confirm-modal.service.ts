import { Injectable } from '@angular/core';
import type { AppConfirmModalInputs } from '../interfaz/app-confirm-modal.interfaz';
import {
  APP_CONFIRM_MODAL_DEFAULTS,
  APP_CONFIRM_MODAL_PRESETS,
} from '../consts/app-confirm-modal.const';

/**
 * Servicio de lógica reutilizable para <app-confirm-modal>.
 * Encapsula la resolución de presets y la validación de acciones del modal.
 */
@Injectable()
export class AppConfirmModalService {
  /** Resuelve los estilos del modal según los inputs */
  resolveStyles(inputs: Partial<AppConfirmModalInputs>) {
    return {
      accentColor:
        inputs['accentColor'] ?? APP_CONFIRM_MODAL_DEFAULTS['accentColor'],
    };
  }

  /** Obtiene el preset de texto según el tipo de modal */
  getPreset(severity: string) {
    return (
      APP_CONFIRM_MODAL_PRESETS[
        severity as keyof typeof APP_CONFIRM_MODAL_PRESETS
      ] ?? {
        title: '',
        confirmLabel: APP_CONFIRM_MODAL_DEFAULTS['confirmLabel'],
        cancelLabel: APP_CONFIRM_MODAL_DEFAULTS['cancelLabel'],
      }
    );
  }

  /** Indica si el modal es de tipo crítica (cancela una acción) */
  isCritical(inputs: Partial<AppConfirmModalInputs>): boolean {
    return inputs['accentColor'] === '#EAB308';
  }
}
