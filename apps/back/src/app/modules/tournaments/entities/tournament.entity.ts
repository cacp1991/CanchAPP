import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Discipline } from '../../disciplines/entities/discipline.entity';
import { User } from '../../users/entities/user.entity';
import { Venue } from '../../venues/entities/venue.entity';

export type TournamentStatus = 'Abierto' | 'Cerrado' | 'Finalizado';

@Entity('tournaments')
@Check('CHK_tournaments_max_slots_range', '"max_slots" BETWEEN 2 AND 64')
@Check('CHK_tournaments_slots_non_negative', '"slots_remaining" >= 0')
export class Tournament {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  created_by_admin_id!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_admin_id' })
  created_by_admin?: User;

  @Column({ type: 'uuid' })
  venue_id!: string;

  @ManyToOne(() => Venue, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'venue_id' })
  venue?: Venue;

  @Column({ type: 'uuid' })
  discipline_id!: string;

  @ManyToOne(() => Discipline, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'discipline_id' })
  discipline?: Discipline;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'date' })
  event_date!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  prize_cop!: number;

  @Column({ type: 'smallint' })
  max_slots!: number;

  @Column({ type: 'smallint' })
  slots_remaining!: number;

  @Column({ type: 'varchar', length: 20, default: 'Abierto' })
  status!: TournamentStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  image_url!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
