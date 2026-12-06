import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBiometricPatternHash1720000000000 implements MigrationInterface {
  name = 'AddBiometricPatternHash1720000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_biometric_devices" ADD COLUMN IF NOT EXISTS "pattern_hash" character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_biometric_devices" DROP COLUMN IF EXISTS "pattern_hash"`,
    );
  }
}
