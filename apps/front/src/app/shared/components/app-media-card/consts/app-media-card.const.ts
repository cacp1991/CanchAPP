import type {
  AppMediaCardInputs,
  AppMediaCardVariant,
} from '../interfaz/app-media-card.interfaz';

/**
 * Valores por defecto y constantes del componente <app-media-card>.
 */

export const APP_MEDIA_CARD_DEFAULTS: Required<
  Omit<AppMediaCardInputs, 'variant' | 'title'>
> = {
  subtitle: '',
  imageUrl: '',
  badgeText: '',
  badgeColor: '#94A3B8',
  actionLabel: '',
  eyebrow: '',
  highlightText: '',
  badgeBgColor: '',
  badgeTextColor: '',
  badgeBorderColor: '',
  loading: false,
};

/** Mapeo de variantes a colores de badge */
export const APP_MEDIA_CARD_VARIANTS: Record<
  AppMediaCardVariant,
  { badgeColor: string }
> = {
  discipline: { badgeColor: '#A3E635' },
  venue: { badgeColor: '#94A3B8' },
  match: { badgeColor: '#22C55E' },
  'match-hero': { badgeColor: '#A3E635' },
  tournament: { badgeColor: '#3B82F6' },
  'tournament-hero': { badgeColor: '#EF4444' },
  reservation: { badgeColor: '#22C55E' },
};
