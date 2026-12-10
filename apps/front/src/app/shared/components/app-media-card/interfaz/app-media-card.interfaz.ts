/**
 * Interfaz y tipos del componente <app-media-card>.
 * Wrapper de p-card + p-tag para tarjetas de disciplinas, sedes, partidos y torneos.
 */

export interface AppMediaCardInputs {
  /** Variante visual de la tarjeta */
  variant: AppMediaCardVariant;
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
  /** Texto superior izquierdo (ej. código y disciplina de reserva) */
  eyebrow?: string;
  /** Texto destacado al final del subtítulo (ej. precio COP) */
  highlightText?: string;
  /** Color de fondo del badge en tarjetas de reserva */
  badgeBgColor?: string;
  /** Color de texto del badge en tarjetas de reserva */
  badgeTextColor?: string;
  /** Color de borde del badge en tarjetas de reserva */
  badgeBorderColor?: string;
  /** Muestra un skeleton shimmer en lugar del contenido de la tarjeta */
  loading?: boolean;
}

export interface AppMediaCardOutputs {
  /** Emite true cuando se pulsa el botón de acción */
  onAction: boolean;
  /** Emite evento cuando se pulsa la acción */
  actionClicked: void;
}

export type AppMediaCardVariant =
  | 'discipline'
  | 'venue'
  | 'match'
  | 'match-hero'
  | 'tournament'
  | 'tournament-hero'
  | 'reservation';
