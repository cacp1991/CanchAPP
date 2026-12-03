import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { OpenMatch } from '../../open-matches/entities/open-match.entity';
import { User } from '../../users/entities/user.entity';

@Entity('open_match_participants')
export class OpenMatchParticipant {
  @PrimaryColumn({ type: 'uuid' })
  match_id!: string;

  @ManyToOne(() => OpenMatch, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'match_id' })
  match?: OpenMatch;

  @PrimaryColumn({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @CreateDateColumn({ type: 'timestamptz' })
  joined_at!: Date;
}
