/**
 * Interfaz y tipos del componente <app-form-field>.
 * Wrapper unificado sobre pInputText, p-password, p-inputnumber, p-datepicker y p-select.
 */

export interface AppFormFieldInputs {
  /** Tipo de control PrimeNG: text | email | password | number | date | select */
  type: AppFormFieldType;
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
  /** Placeholder personalizado (prioritario sobre el valor por tipo) */
  placeholder?: string;
  /** Ícono de PrimeIcons a la izquierda del campo */
  icon?: string;
  /** Activa bordes suaves tipo cápsula/tarjeta del mockup */
  rounded?: boolean;
  /** Atributo autocomplete HTML */
  autocomplete?: string;
  /** Formato de fecha para p-datepicker */
  dateFormat?: string;
  /** Muestra un spinner dentro del campo mientras carga opciones o valida */
  loading?: boolean;
  /** Muestra un skeleton shimmer en lugar del control */
  skeleton?: boolean;
}

export interface AppFormFieldOutputs {
  /** Emite el valor del campo cuando cambia */
  valueChange: unknown;
}

export type AppFormFieldType =
  'text' | 'email' | 'password' | 'number' | 'date' | 'select';
