import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('disciplines')
@Unique('UQ_disciplines_slug', ['slug'])
@Unique('UQ_disciplines_name', ['name'])
export class Discipline {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 40 })
  slug!: string;

  @Column({ type: 'varchar', length: 60 })
  name!: string;

  @Column({ type: 'varchar', length: 32 })
  icon!: string;

  @Column({ type: 'varchar', length: 255 })
  image_url!: string;

  @Column({ type: 'smallint', default: 0 })
  display_order!: number;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;
}
