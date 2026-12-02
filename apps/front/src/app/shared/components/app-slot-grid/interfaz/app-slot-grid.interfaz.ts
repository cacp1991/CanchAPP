/**
 * Interfaz y tipos del componente <app-slot-grid>.
 * Wrapper de p-selectbutton para pestañas y franjas horarias.
 */

export type AppSlotGridVariant = 'grid' | 'pill';

export interface AppSlotGridInputs {
  /** Ítems de la grilla / pestañas */
  items: Array<{ label: string; value: unknown; disabled?: boolean }>;
  /** Número de columnas */
  columns: number;
  /** Color de fondo del ítem activo */
  activeBgColor?: string;
  /** Color del texto del ítem activo */
  activeTextColor?: string;
  /** Permite selección múltiple */
  multiple?: boolean;
  /** Variante visual: grilla estándar o selector píldora */
  variant?: AppSlotGridVariant;
}

export interface AppSlotGridOutputs {
  /** Emite el valor o valores seleccionados */
  selectionChange: unknown | Array<unknown>;
}

export type AppSlotGridMode = 'single' | 'multiple';
