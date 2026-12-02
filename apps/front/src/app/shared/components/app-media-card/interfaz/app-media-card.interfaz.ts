/**
 * Interfaz y tipos del componente <app-media-card>.
 * Wrapper de p-card + p-tag para tarjetas de disciplinas, sedes, partidos y torneos.
 */

export interface AppMediaCardInputs {
  /** Variante visual de la tarjeta */
  variant: string;
  /** Título de la tarjeta */
  title: string;
  /** Subtítulo o descripción corta */
  subtitle?: string;
  /** URL de la imagen */
  imageUrl?: string;
  /** Texto del badge */
  badgeText?: string;
  /** Color del badge */
  badgeColor?: string;
  /** Etiqueta del botón de acción */
  actionLabel?: string;
}

export interface AppMediaCardOutputs {
  /** Emite true cuando se pulsa el botón de acción */
  onAction: boolean;
}

export type AppMediaCardVariant = 'discipline' | 'venue' | 'match' | 'tournament';
