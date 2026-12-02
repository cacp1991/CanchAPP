/**
 * Contratos de datos para la vista de Torneos (HU-14).
 */

export type TournamentDiscipline = 'padel' | 'tenis' | 'futbol';

export type TournamentFilter = 'all' | TournamentDiscipline | 'enrolled';

export interface TournamentItem {
  id: string;
  title: string;
  discipline: TournamentDiscipline;
  sportIcon: string;
  prizeAmount: number;
  dateLabel: string;
  venue: string;
  slotsRemaining: number;
  maxSlots: number;
  enrolled: boolean;
  imageUrl: string;
}

export interface TournamentBannerState {
  title: string;
  detail: string;
  icon: string;
  accentColor: string;
  bgColor: string;
}

export interface TournamentCounts {
  total: number;
  enrolled: number;
  availableSlots: number;
}

export interface TournamentNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
}

export interface TournamentFilterOption {
  id: TournamentFilter;
  label: string;
}
