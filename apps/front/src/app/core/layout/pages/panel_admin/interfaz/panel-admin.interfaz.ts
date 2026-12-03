/**
 * Contratos TypeScript de la página Panel de Administración del Club (HU-15 y HU-16).
 */

export interface DisciplineOption {
  label: string;
  value: string;
}

export interface CourtRecord {
  id: string;
  name: string;
  discipline: string;
  venue: string;
  schedule: string;
  hourlyRate: number;
}

export interface CreateCourtPayload {
  name: string;
  discipline: string;
  venue: string;
  schedule: string;
  hourlyRate: number;
}

export interface TournamentRecord {
  id: string;
  name: string;
  discipline: string;
  eventDate: string;
  prize: string;
  slots: number;
}

export interface CreateTournamentPayload {
  name: string;
  discipline: string;
  eventDate: Date | string;
  prize: string;
  slots: number;
}

export interface AdminBannerState {
  title: string;
  detail: string;
  accentColor: string;
  bgColor: string;
  icon: string;
}

export interface AdminActionResult<T> {
  ok: boolean;
  banner: AdminBannerState;
  data?: T;
}
