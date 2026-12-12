import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBiometricPatternHash1720000000000 implements MigrationInterface {
  name = 'AddBiometricPatternHash1720000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_biometric_devices" ADD COLUMN IF NOT EXISTS "pattern_hash" character varying(255)`,
    );

    await queryRunner.query(
      `ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "territory_type" character varying(24) NOT NULL DEFAULT 'urbano'`,
    );
    await queryRunner.query(
      `ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "department" character varying(80)`,
    );
    await queryRunner.query(
      `ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "is_mock_data" boolean NOT NULL DEFAULT false`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_locations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "label" character varying(100) NOT NULL,
        "territory_type" character varying(24) NOT NULL DEFAULT 'ciudad',
        "city" character varying(80) NOT NULL,
        "neighborhood" character varying(80),
        "latitude" numeric(9,6) NOT NULL,
        "longitude" numeric(9,6) NOT NULL,
        "is_default" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_locations" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_user_locations_lat" CHECK ("latitude" >= -90 AND "latitude" <= 90),
        CONSTRAINT "CHK_user_locations_lng" CHECK ("longitude" >= -180 AND "longitude" <= 180),
        CONSTRAINT "FK_user_locations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_locations_user_default"
      ON "user_locations" ("user_id", "is_default")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_user_locations_user_default"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "user_locations"`);
    await queryRunner.query(
      `ALTER TABLE "venues" DROP COLUMN IF EXISTS "is_mock_data"`,
    );
    await queryRunner.query(
      `ALTER TABLE "venues" DROP COLUMN IF EXISTS "department"`,
    );
    await queryRunner.query(
      `ALTER TABLE "venues" DROP COLUMN IF EXISTS "territory_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_biometric_devices" DROP COLUMN IF EXISTS "pattern_hash"`,
    );
  }
}
