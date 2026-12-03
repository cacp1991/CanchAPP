import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reservation } from '../../reservations/entities/reservation.entity';

export type PaymentStatus = 'Pendiente' | 'Pagado' | 'Vencido' | 'Reembolsado';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  reservation_id!: string;

  @ManyToOne(() => Reservation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reservation_id' })
  reservation?: Reservation;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount_cop!: number;

  @Column({ type: 'varchar', length: 20, default: 'Pendiente' })
  status!: PaymentStatus;

  @Column({ type: 'varchar', length: 32, nullable: true })
  method!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  due_at!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  paid_at!: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  external_ref!: string | null;
}
