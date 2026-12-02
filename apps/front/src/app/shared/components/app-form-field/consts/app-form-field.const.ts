import type { AppFormFieldInputs, AppFormFieldType } from '../interfaz/app-form-field.interfaz';

/**
 * Valores por defecto y constantes del componente <app-form-field>.
 */

export const APP_FORM_FIELD_DEFAULTS: Required<Omit<AppFormFieldInputs, 'control' | 'type' | 'label'>> = {
  accentColor: '#94A3B8',
  minDate: '',
  options: [],
  errorMap: {},
};

/** Placeholders por tipo de campo */
export const APP_FORM_FIELD_PLACEHOLDERS: Record<AppFormFieldType, string> = {
  text: 'Escriba aquí...',
  password: '••••••••',
  number: '0',
  date: 'YYYY-MM-DD',
  select: 'Seleccione una opción',
};
