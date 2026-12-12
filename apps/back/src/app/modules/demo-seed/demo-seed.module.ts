import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RateLimitGuard } from '../../common/guards/rate-limit.guard';
import { Court } from '../courts/entities/court.entity';
import { Discipline } from '../disciplines/entities/discipline.entity';
import { OpenMatch } from '../open-matches/entities/open-match.entity';
import { Payment } from '../payments/entities/payment.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { Venue } from '../venues/entities/venue.entity';
import { DemoSeedController } from './demo-seed.controller';
import { DemoSeedService } from './demo-seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Discipline,
      Venue,
      Court,
      OpenMatch,
      Tournament,
      Reservation,
      Payment,
    ]),
  ],
  controllers: [DemoSeedController],
  providers: [DemoSeedService, RateLimitGuard],
  exports: [DemoSeedService],
})
export class DemoSeedModule {}
