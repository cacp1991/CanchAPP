import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

export type UserRole = 'deportista' | 'admin';
export type AuthProvider = 'email' | 'google';

@Entity('users')
@Unique('UQ_users_email', ['email'])
@Unique('UQ_users_google_sub', ['google_sub'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 60 })
  full_name!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password_hash!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'deportista' })
  role!: UserRole;

  @Column({ type: 'varchar', length: 20, default: 'email' })
  auth_provider!: AuthProvider;

  @Column({ type: 'varchar', length: 128, nullable: true })
  google_sub!: string | null;

  @Column({ type: 'smallint', default: 0 })
  failed_login_attempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  locked_until!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;
}
