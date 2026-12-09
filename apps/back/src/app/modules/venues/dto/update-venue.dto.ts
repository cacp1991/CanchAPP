export class UpdateVenueDto {
  admin_user_id?: string;
  name?: string;
  neighborhood?: string;
  city?: string;
  department?: string | null;
  territory_type?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  is_mock_data?: boolean;
}
