import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Court } from '../../courts/entities/court.entity';
import { Discipline } from '../../disciplines/entities/discipline.entity';
import { User } from '../../users/entities/user.entity';

export type OpenMatchSkillLevel = 'Recreativo' | 'Intermedio' | 'Avanzado';
export type OpenMatchStatus = 'Abierto' | 'Completo' | 'Cancelado';

@Entity('open_matches')
@Check('CHK_open_matches_slots_non_negative', '"slots_remaining" >= 0')
export class OpenMatch {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  creator_user_id!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'creator_user_id' })
  creator_user?: User;

  @Column({ type: 'uuid' })
  court_id!: string;

  @ManyToOne(() => Court, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'court_id' })
  court?: Court;

  @Column({ type: 'uuid' })
  discipline_id!: string;

  @ManyToOne(() => Discipline, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'discipline_id' })
  discipline?: Discipline;

  @Column({ type: 'timestamptz' })
  starts_at!: Date;

  @Column({ type: 'varchar', length: 20 })
  skill_level!: OpenMatchSkillLevel;

  @Column({ type: 'smallint' })
  max_players!: number;

  @Column({ type: 'smallint' })
  slots_remaining!: number;

  @Column({ type: 'varchar', length: 20, default: 'Abierto' })
  status!: OpenMatchStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  image_url!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
