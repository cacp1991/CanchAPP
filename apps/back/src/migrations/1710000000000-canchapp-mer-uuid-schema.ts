import { MigrationInterface, QueryRunner } from 'typeorm';

export class CanchappMerUuidSchema1710000000000 implements MigrationInterface {
  name = 'CanchappMerUuidSchema1710000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Migrar users de SERIAL a UUID conservando filas previas y agregando atributos E1
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_email"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "users_legacy"`);
    await queryRunner.query(
      `ALTER TABLE "users_legacy" RENAME CONSTRAINT "PK_users" TO "PK_users_legacy"`,
    );
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "full_name" character varying(60) NOT NULL,
        "email" character varying(255) NOT NULL,
        "password_hash" character varying(255),
        "role" character varying(20) NOT NULL DEFAULT 'deportista',
        "auth_provider" character varying(20) NOT NULL DEFAULT 'email',
        "google_sub" character varying(128),
        "failed_login_attempts" smallint NOT NULL DEFAULT 0,
        "locked_until" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "UQ_users_google_sub" UNIQUE ("google_sub")
      )
    `);
    await queryRunner.query(`
      INSERT INTO "users" ("full_name", "email", "password_hash", "created_at", "updated_at")
      SELECT LEFT("name", 60), "email", "password", "created_at", "created_at"
      FROM "users_legacy"
    `);
    await queryRunner.query(`DROP TABLE "users_legacy"`);

    await queryRunner.query(`
      CREATE TABLE "user_biometric_devices" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "device_fingerprint" character varying(128) NOT NULL,
        "public_key" text NOT NULL,
        "enabled" boolean NOT NULL DEFAULT true,
        "failed_attempts" smallint NOT NULL DEFAULT 0,
        "last_verified_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_biometric_devices" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_biometric_device_fingerprint" UNIQUE ("device_fingerprint"),
        CONSTRAINT "FK_biometric_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "password_reset_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" character varying(128) NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "used_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_password_reset_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_password_reset_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "FK_reset_token_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "disciplines" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "slug" character varying(40) NOT NULL,
        "name" character varying(60) NOT NULL,
        "icon" character varying(32) NOT NULL,
        "image_url" character varying(255) NOT NULL,
        "display_order" smallint NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_disciplines" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_disciplines_slug" UNIQUE ("slug"),
        CONSTRAINT "UQ_disciplines_name" UNIQUE ("name")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "venues" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "admin_user_id" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "neighborhood" character varying(80) NOT NULL,
        "city" character varying(80) NOT NULL,
        "address" character varying(200) NOT NULL,
        "latitude" numeric(9,6) NOT NULL,
        "longitude" numeric(9,6) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_venues" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_venues_name" UNIQUE ("name"),
        CONSTRAINT "FK_venues_admin_user" FOREIGN KEY ("admin_user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "courts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "venue_id" uuid NOT NULL,
        "discipline_id" uuid NOT NULL,
        "name" character varying(100) NOT NULL,
        "open_time" TIME NOT NULL,
        "close_time" TIME NOT NULL,
        "hourly_rate_cop" numeric(12,2) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_courts" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_courts_venue_name" UNIQUE ("venue_id", "name"),
        CONSTRAINT "CHK_courts_hourly_rate_positive" CHECK ("hourly_rate_cop" > 0),
        CONSTRAINT "FK_courts_venue" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_courts_discipline" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "reservations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(20) NOT NULL,
        "user_id" uuid NOT NULL,
        "court_id" uuid NOT NULL,
        "booking_date" date NOT NULL,
        "start_time" TIME NOT NULL,
        "end_time" TIME NOT NULL,
        "total_cop" numeric(12,2) NOT NULL,
        "status" character varying(24) NOT NULL DEFAULT 'Pendiente de pago',
        "cancelled_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_reservations" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_reservations_code" UNIQUE ("code"),
        CONSTRAINT "FK_reservations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_reservations_court" FOREIGN KEY ("court_id") REFERENCES "courts"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_reservations_active_slot"
      ON "reservations" ("court_id", "booking_date", "start_time")
      WHERE "status" <> 'Cancelada'
    `);

    await queryRunner.query(`
      CREATE TABLE "payments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "reservation_id" uuid NOT NULL,
        "amount_cop" numeric(12,2) NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'Pendiente',
        "method" character varying(32),
        "due_at" TIMESTAMP WITH TIME ZONE,
        "paid_at" TIMESTAMP WITH TIME ZONE,
        "external_ref" character varying(64),
        CONSTRAINT "PK_payments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payments_reservation" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "open_matches" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "creator_user_id" uuid NOT NULL,
        "court_id" uuid NOT NULL,
        "discipline_id" uuid NOT NULL,
        "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "skill_level" character varying(20) NOT NULL,
        "max_players" smallint NOT NULL,
        "slots_remaining" smallint NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'Abierto',
        "image_url" character varying(255),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_open_matches" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_open_matches_slots_non_negative" CHECK ("slots_remaining" >= 0),
        CONSTRAINT "FK_open_matches_creator" FOREIGN KEY ("creator_user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_open_matches_court" FOREIGN KEY ("court_id") REFERENCES "courts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_open_matches_discipline" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "open_match_participants" (
        "match_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_open_match_participants" PRIMARY KEY ("match_id", "user_id"),
        CONSTRAINT "FK_omp_match" FOREIGN KEY ("match_id") REFERENCES "open_matches"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_omp_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "tournaments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_by_admin_id" uuid NOT NULL,
        "venue_id" uuid NOT NULL,
        "discipline_id" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "event_date" date NOT NULL,
        "prize_cop" numeric(12,2) NOT NULL,
        "max_slots" smallint NOT NULL,
        "slots_remaining" smallint NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'Abierto',
        "image_url" character varying(255),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tournaments" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_tournaments_max_slots_range" CHECK ("max_slots" BETWEEN 2 AND 64),
        CONSTRAINT "CHK_tournaments_slots_non_negative" CHECK ("slots_remaining" >= 0),
        CONSTRAINT "FK_tournaments_admin" FOREIGN KEY ("created_by_admin_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tournaments_venue" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_tournaments_discipline" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "tournament_enrollments" (
        "tournament_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "team_name" character varying(80),
        "enrolled_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tournament_enrollments" PRIMARY KEY ("tournament_id", "user_id"),
        CONSTRAINT "FK_te_tournament" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_te_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "category" character varying(32) NOT NULL,
        "severity" character varying(16) NOT NULL DEFAULT 'info',
        "title" character varying(120) NOT NULL,
        "detail" character varying(255) NOT NULL,
        "reservation_id" uuid,
        "tournament_id" uuid,
        "is_read" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notifications_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_notifications_reservation" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_notifications_tournament" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE SET NULL
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "tournament_enrollments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "tournaments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "open_match_participants"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "open_matches"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payments"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_reservations_active_slot"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "reservations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "courts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "venues"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "disciplines"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "password_reset_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_biometric_devices"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "name" character varying NOT NULL,
        "email" character varying NOT NULL,
        "password" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_email" ON "users" ("email")`,
    );
  }
}
