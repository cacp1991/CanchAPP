/**
 * Contratos de datos para la landing page Explorar (HU-07).
 */

export type ExplorerDisciplineId = string;

export type ExplorerGpsMode = 'gps' | 'north';

export interface ExplorerClubItem {
  id: string;
  courtId: string;
  venueId?: string;
  disciplineId: ExplorerDisciplineId;
  disciplineLabel: string;
  distanceKm: number;
  altDistanceKm: number;
  name: string;
  courtLabel: string;
  neighborhood: string;
  city: string;
  territoryType?: string;
  latitude?: number;
  longitude?: number;
  priceCop: number;
}

export interface ExplorerDisciplineItem {
  id: ExplorerDisciplineId;
  label: string;
  icon: string;
  imageUrl: string;
}

export interface ExplorerBannerState {
  title: string;
  detail: string;
  icon: string;
  accentColor: string;
  bgColor: string;
  actionLabel?: string;
}

export interface ExplorerNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
}
