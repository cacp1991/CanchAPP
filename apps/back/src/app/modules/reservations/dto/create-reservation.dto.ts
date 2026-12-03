import { ReservationStatus } from '../entities/reservation.entity';

export class CreateReservationDto {
  code?: string;
  user_id!: string;
  court_id!: string;
  booking_date!: string;
  start_time!: string;
  end_time!: string;
  total_cop!: number;
  status?: ReservationStatus;
}
