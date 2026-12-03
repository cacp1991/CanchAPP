import {
  OpenMatchSkillLevel,
  OpenMatchStatus,
} from '../entities/open-match.entity';

export class UpdateOpenMatchDto {
  starts_at?: Date | string;
  skill_level?: OpenMatchSkillLevel;
  max_players?: number;
  slots_remaining?: number;
  status?: OpenMatchStatus;
  image_url?: string | null;
}
