export class CreateVenueWithCourtDto {
  admin_user_id!: string;
  venue_name!: string;
  neighborhood!: string;
  city!: string;
  department?: string | null;
  territory_type?: string;
  address!: string;
  latitude!: number;
  longitude!: number;
  is_mock_data?: boolean;
  discipline_id!: string;
  court_name!: string;
  open_time!: string;
  close_time!: string;
  hourly_rate_cop!: number;
}
