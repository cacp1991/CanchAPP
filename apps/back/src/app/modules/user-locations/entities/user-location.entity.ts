import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type TerritoryType =
  'ciudad' | 'municipio' | 'vereda' | 'corregimiento' | 'urbano';

@Entity('user_locations')
@Index('IDX_user_locations_user_default', ['user_id', 'is_default'])
@Check('CHK_user_locations_lat', '"latitude" >= -90 AND "latitude" <= 90')
@Check('CHK_user_locations_lng', '"longitude" >= -180 AND "longitude" <= 180')
export class UserLocation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'varchar', length: 100 })
  label!: string;

  @Column({ type: 'varchar', length: 24, default: 'ciudad' })
  territory_type!: TerritoryType | string;

  @Column({ type: 'varchar', length: 80 })
  city!: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  neighborhood!: string | null;

  @Column({ type: 'numeric', precision: 9, scale: 6 })
  latitude!: number;

  @Column({ type: 'numeric', precision: 9, scale: 6 })
  longitude!: number;

  @Column({ type: 'boolean', default: false })
  is_default!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
