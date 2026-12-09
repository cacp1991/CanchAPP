import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { config as loadEnv } from 'dotenv';

for (const envPath of [
  resolve(process.cwd(), 'apps/back/.env'),
  resolve(process.cwd(), '.env'),
]) {
  if (existsSync(envPath)) {
    loadEnv({ path: envPath });
  }
}
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GoogleOAuthModule } from './integrations/google-oauth/google-oauth.module';
import { SmtpModule } from './integrations/smtp/smtp.module';
import { WebAuthnModule } from './integrations/webauthn/webauthn.module';
import { CourtsModule } from './modules/courts/courts.module';
import { Court } from './modules/courts/entities/court.entity';
import { DemoSeedModule } from './modules/demo-seed/demo-seed.module';
import { DisciplinesModule } from './modules/disciplines/disciplines.module';
import { Discipline } from './modules/disciplines/entities/discipline.entity';
import { Notification } from './modules/notifications/entities/notification.entity';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OpenMatchParticipant } from './modules/open-match-participants/entities/open-match-participant.entity';
import { OpenMatchParticipantsModule } from './modules/open-match-participants/open-match-participants.module';
import { OpenMatch } from './modules/open-matches/entities/open-match.entity';
import { OpenMatchesModule } from './modules/open-matches/open-matches.module';
import { PasswordResetToken } from './modules/password-reset-tokens/entities/password-reset-token.entity';
import { PasswordResetTokensModule } from './modules/password-reset-tokens/password-reset-tokens.module';
import { Payment } from './modules/payments/entities/payment.entity';
import { PaymentsModule } from './modules/payments/payments.module';
import { Reservation } from './modules/reservations/entities/reservation.entity';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { TournamentEnrollment } from './modules/tournament-enrollments/entities/tournament-enrollment.entity';
import { TournamentEnrollmentsModule } from './modules/tournament-enrollments/tournament-enrollments.module';
import { Tournament } from './modules/tournaments/entities/tournament.entity';
import { TournamentsModule } from './modules/tournaments/tournaments.module';
import { UserBiometricDevice } from './modules/user-biometric-devices/entities/user-biometric-device.entity';
import { UserBiometricDevicesModule } from './modules/user-biometric-devices/user-biometric-devices.module';
import { UserLocation } from './modules/user-locations/entities/user-location.entity';
import { UserLocationsModule } from './modules/user-locations/user-locations.module';
import { User } from './modules/users/entities/user.entity';
import { UsersModule } from './modules/users/users.module';
import { Venue } from './modules/venues/entities/venue.entity';
import { VenuesModule } from './modules/venues/venues.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5432', 10),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_DATABASE ?? 'canchapp',
      entities: [
        User,
        UserBiometricDevice,
        PasswordResetToken,
        Discipline,
        Venue,
        Court,
        Reservation,
        Payment,
        Notification,
        OpenMatch,
        OpenMatchParticipant,
        Tournament,
        TournamentEnrollment,
        UserLocation,
      ],
      synchronize: false,
      logging: false,
    }),
    UsersModule,
    UserBiometricDevicesModule,
    PasswordResetTokensModule,
    DisciplinesModule,
    VenuesModule,
    CourtsModule,
    ReservationsModule,
    PaymentsModule,
    NotificationsModule,
    OpenMatchesModule,
    OpenMatchParticipantsModule,
    TournamentsModule,
    TournamentEnrollmentsModule,
    UserLocationsModule,
    DemoSeedModule,
    SmtpModule,
    GoogleOAuthModule,
    WebAuthnModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
