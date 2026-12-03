import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Discipline } from '../../disciplines/entities/discipline.entity';
import { Venue } from '../../venues/entities/venue.entity';

@Entity('courts')
@Unique('UQ_courts_venue_name', ['venue_id', 'name'])
@Check('CHK_courts_hourly_rate_positive', '"hourly_rate_cop" > 0')
export class Court {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  venue_id!: string;

  @ManyToOne(() => Venue, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'venue_id' })
  venue?: Venue;

  @Column({ type: 'uuid' })
  discipline_id!: string;

  @ManyToOne(() => Discipline, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'discipline_id' })
  discipline?: Discipline;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'time' })
  open_time!: string;

  @Column({ type: 'time' })
  close_time!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  hourly_rate_cop!: number;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
