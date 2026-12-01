/**
 * Interfaz y tipos del componente <app-form-field>.
 * Wrapper unificado sobre pInputText, p-password, p-inputnumber, p-datepicker y p-select.
 */

export interface AppFormFieldInputs {
  /** Tipo de control PrimeNG: text | password | number | date | select */
  type: 'text' | 'password' | 'number' | 'date' | 'select';
  /** Etiqueta visible del campo */
  label: string;
  /** Control de formulario reactivo (FormControl) */
  control: unknown;
  /** Color de acento del campo */
  accentColor?: string;
  /** Fecha mínima permitida (solo type="date") */
  minDate?: string;
  /** Opciones para p-select */
  options?: Array<{ label: string; value: unknown }>;
  /** Mapa de mensajes de error por tipo de validación */
  errorMap?: Record<string, string>;
}

export interface AppFormFieldOutputs {
  /** Emite el valor del campo cuando cambia */
  valueChange: unknown;
}

export type AppFormFieldType = 'text' | 'password' | 'number' | 'date' | 'select';
