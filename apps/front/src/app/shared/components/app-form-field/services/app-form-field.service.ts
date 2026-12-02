import { Injectable } from '@angular/core';
import type { AppFormFieldInputs } from '../interfaz/app-form-field.interfaz';
import { APP_FORM_FIELD_PLACEHOLDERS } from '../consts/app-form-field.const';

/**
 * Servicio de lógica reutilizable para <app-form-field>.
 * Encapsula el mapeo de errores y la resolución de placeholders por tipo de campo.
 */
@Injectable()
export class AppFormFieldService {
  /** Resuelve el mensaje de error para una clave de validación dada */
  resolveErrorMessage(
    inputs: Partial<AppFormFieldInputs>,
    errorKey: string,
  ): string {
    return inputs.errorMap?.[errorKey] ?? 'Este campo es obligatorio';
  }

  /** Resuelve el placeholder priorizando el configurado explícitamente */
  resolvePlaceholder(inputs: Partial<AppFormFieldInputs>): string {
    if (inputs.placeholder) {
      return inputs.placeholder;
    }
    const type = inputs.type as keyof typeof APP_FORM_FIELD_PLACEHOLDERS;
    return APP_FORM_FIELD_PLACEHOLDERS[type] ?? '';
  }

  /** Indica si el campo requiere fecha mínima */
  requiresMinDate(inputs: Partial<AppFormFieldInputs>): boolean {
    return inputs.type === 'date';
  }
}
