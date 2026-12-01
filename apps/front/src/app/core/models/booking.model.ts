export type BookingStatus = 'Confirmada' | 'Pendiente de pago' | 'Cancelada';

export interface TimeSlot {
  time: string;
  available: boolean;
  simulatedCollision?: boolean;
}

export interface Booking {
  id: string;
  courtId: string;
  courtName: string;
  venueName: string;
  disciplineId: string;
  disciplineName: string;
  date: string;
  time: string;
  price: number;
  status: BookingStatus;
  startDateTimeIso: string;
}
