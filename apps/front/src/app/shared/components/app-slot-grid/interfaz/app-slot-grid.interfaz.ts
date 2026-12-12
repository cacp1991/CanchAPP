/**
 * Interfaz y tipos del componente <app-slot-grid>.
 * Wrapper de p-selectbutton para pestañas y franjas horarias.
 */

export type AppSlotGridVariant = 'grid' | 'pill' | 'slots';

export interface AppSlotGridItem {
  label: string;
  value: unknown;
  disabled?: boolean;
  sublabel?: string;
}

export interface AppSlotGridInputs {
  /** Ítems de la grilla / pestañas */
  items: AppSlotGridItem[];
  /** Número de columnas */
  columns: number;
  /** Color de fondo del ítem activo */
  activeBgColor?: string;
  /** Color del texto del ítem activo */
  activeTextColor?: string;
  /** Permite selección múltiple */
  multiple?: boolean;
  /** Variante visual: grilla estándar, selector píldora o franjas horarias */
  variant?: AppSlotGridVariant;
  /** Muestra skeletons shimmer mientras cargan las franjas */
  loading?: boolean;
  /** Cantidad de skeletons a mostrar en estado de carga */
  skeletonCount?: number;
}

export interface AppSlotGridOutputs {
  /** Emite el valor o valores seleccionados */
  selectionChange: unknown | Array<unknown>;
}

export type AppSlotGridMode = 'single' | 'multiple';
