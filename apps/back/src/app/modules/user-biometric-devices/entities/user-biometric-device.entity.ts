import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('user_biometric_devices')
@Unique('UQ_biometric_device_fingerprint', ['device_fingerprint'])
export class UserBiometricDevice {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'varchar', length: 128 })
  device_fingerprint!: string;

  @Column({ type: 'text' })
  public_key!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  pattern_hash!: string | null;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @Column({ type: 'smallint', default: 0 })
  failed_attempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  last_verified_at!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
