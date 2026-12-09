import { TerritoryType } from '../entities/user-location.entity';

export class CreateUserLocationDto {
  user_id!: string;
  label!: string;
  territory_type?: TerritoryType | string;
  city!: string;
  neighborhood?: string | null;
  latitude!: number;
  longitude!: number;
  is_default?: boolean;
}
