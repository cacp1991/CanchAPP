import { TournamentStatus } from '../entities/tournament.entity';

export class CreateTournamentDto {
  created_by_admin_id!: string;
  venue_id!: string;
  discipline_id!: string;
  name!: string;
  event_date!: string;
  prize_cop!: number;
  max_slots!: number;
  slots_remaining?: number;
  status?: TournamentStatus;
  image_url?: string | null;
}
