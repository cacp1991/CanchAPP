import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Court } from '../../courts/entities/court.entity';
import { User } from '../../users/entities/user.entity';

export type ReservationStatus =
  'Confirmada' | 'Pendiente de pago' | 'Cancelada';

@Entity('reservations')
@Unique('UQ_reservations_code', ['code'])
@Index(
  'UQ_reservations_active_slot',
  ['court_id', 'booking_date', 'start_time'],
  {
    unique: true,
    where: `"status" <> 'Cancelada'`,
  },
)
export class Reservation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 20 })
  code!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'uuid' })
  court_id!: string;

  @ManyToOne(() => Court, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'court_id' })
  court?: Court;

  @Column({ type: 'date' })
  booking_date!: string;

  @Column({ type: 'time' })
  start_time!: string;

  @Column({ type: 'time' })
  end_time!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  total_cop!: number;

  @Column({ type: 'varchar', length: 24, default: 'Pendiente de pago' })
  status!: ReservationStatus;

  @Column({ type: 'timestamptz', nullable: true })
  cancelled_at!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
