import { TournamentStatus } from '../entities/tournament.entity';

export class UpdateTournamentDto {
  name?: string;
  event_date?: string;
  prize_cop?: number;
  max_slots?: number;
  slots_remaining?: number;
  status?: TournamentStatus;
  image_url?: string | null;
}
