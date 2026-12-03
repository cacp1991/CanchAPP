import { ReservationStatus } from '../entities/reservation.entity';

export class UpdateReservationDto {
  booking_date?: string;
  start_time?: string;
  end_time?: string;
  total_cop?: number;
  status?: ReservationStatus;
  cancelled_at?: Date | null;
}
