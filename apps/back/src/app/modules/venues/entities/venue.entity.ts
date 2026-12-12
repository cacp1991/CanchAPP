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

@Entity('venues')
@Unique('UQ_venues_name', ['name'])
export class Venue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  admin_user_id!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'admin_user_id' })
  admin_user?: User;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 80 })
  neighborhood!: string;

  @Column({ type: 'varchar', length: 80 })
  city!: string;

  @Column({ type: 'varchar', length: 200 })
  address!: string;

  @Column({ type: 'numeric', precision: 9, scale: 6 })
  latitude!: number;

  @Column({ type: 'numeric', precision: 9, scale: 6 })
  longitude!: number;

  @Column({ type: 'varchar', length: 24, default: 'urbano' })
  territory_type!: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  department!: string | null;

  @Column({ type: 'boolean', default: false })
  is_mock_data!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
