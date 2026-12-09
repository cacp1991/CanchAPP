/**
 * Contratos TypeScript de la página Mis Reservas (HU-11).
 */

export type ReservationStatus =
  'Confirmada' | 'Pendiente de pago' | 'Cancelada';

export type ReservationFilter = 'all' | ReservationStatus;

export interface ReservationItem {
  id: string;
  code?: string;
  discipline: string;
  venue: string;
  court: string;
  city?: string;
  neighborhood?: string;
  latitude?: number;
  longitude?: number;
  scheduleLabel: string;
  priceCop: number;
  status: ReservationStatus;
  minutesUntilStart: number;
}

export interface ReservationBadgeStyle {
  bg: string;
  border: string;
  text: string;
}

export interface ReservationBannerState {
  title: string;
  detail: string;
  accentColor: string;
  bgColor: string;
  icon: string;
}

export interface ReservationCounts {
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
}
