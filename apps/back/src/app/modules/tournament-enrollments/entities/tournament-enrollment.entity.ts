import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Tournament } from '../../tournaments/entities/tournament.entity';
import { User } from '../../users/entities/user.entity';

@Entity('tournament_enrollments')
export class TournamentEnrollment {
  @PrimaryColumn({ type: 'uuid' })
  tournament_id!: string;

  @ManyToOne(() => Tournament, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tournament_id' })
  tournament?: Tournament;

  @PrimaryColumn({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'varchar', length: 80, nullable: true })
  team_name!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  enrolled_at!: Date;
}
