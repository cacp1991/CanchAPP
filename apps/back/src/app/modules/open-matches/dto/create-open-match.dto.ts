import {
  OpenMatchSkillLevel,
  OpenMatchStatus,
} from '../entities/open-match.entity';

export class CreateOpenMatchDto {
  creator_user_id!: string;
  court_id!: string;
  discipline_id!: string;
  starts_at!: Date | string;
  skill_level!: OpenMatchSkillLevel;
  max_players!: number;
  slots_remaining?: number;
  status?: OpenMatchStatus;
  image_url?: string | null;
}
