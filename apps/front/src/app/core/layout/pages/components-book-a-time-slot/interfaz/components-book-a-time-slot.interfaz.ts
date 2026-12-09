/**
 * Contratos TypeScript de la página Reservar un horario (HU-10).
 */

export interface BookingVenueOption {
  id: string;
  venueId: string;
  label: string;
  venue: string;
  court: string;
  priceCop: number;
  openTime?: string;
  closeTime?: string;
}

export interface TimeSlotOption {
  label: string;
  value: string;
  disabled?: boolean;
  sublabel?: string;
}

export interface BookingBannerState {
  title: string;
  detail: string;
  accentColor: string;
  bgColor: string;
  icon: string;
  actionLabel?: string;
}

export interface BookingSummary {
  venue: string;
  court: string;
  dateIso: string;
  time: string;
  priceFormatted: string;
}

export interface BookingConfirmationResult {
  ok: boolean;
  collision?: boolean;
  banner: BookingBannerState;
}
