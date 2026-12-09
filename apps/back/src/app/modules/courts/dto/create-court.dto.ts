export class CreateCourtDto {
  venue_id!: string;
  discipline_id!: string;
  name!: string;
  open_time!: string;
  close_time!: string;
  hourly_rate_cop!: number;
  is_active?: boolean;
}
