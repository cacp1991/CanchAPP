/**
 * Contratos de datos para la vista de Partidos abiertos (HU-13).
 */

export type OpenMatchDiscipline = string;

export type OpenMatchFilter = 'all' | OpenMatchDiscipline | 'joined';

export interface OpenMatchItem {
  id: string;
  courtId?: string;
  venueId?: string;
  discipline: OpenMatchDiscipline;
  sportIcon: string;
  disciplineLabel: string;
  scheduleLabel: string;
  levelLabel: string;
  venue: string;
  city?: string;
  neighborhood?: string;
  latitude?: number;
  longitude?: number;
  slotsRemaining: number;
  maxPlayers: number;
  joined: boolean;
  imageUrl: string;
}

export interface OpenMatchBannerState {
  title: string;
  detail: string;
  icon: string;
  accentColor: string;
  bgColor: string;
}

export interface OpenMatchCounts {
  total: number;
  joined: number;
  availableSlots: number;
}

export interface OpenMatchNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
}

export interface OpenMatchFilterOption {
  id: OpenMatchFilter;
  label: string;
}
