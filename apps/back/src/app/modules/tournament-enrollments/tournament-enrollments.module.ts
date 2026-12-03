import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { TournamentEnrollment } from './entities/tournament-enrollment.entity';
import { TournamentEnrollmentsController } from './tournament-enrollments.controller';
import { TournamentEnrollmentsService } from './tournament-enrollments.service';

@Module({
  imports: [TypeOrmModule.forFeature([TournamentEnrollment, Tournament])],
  controllers: [TournamentEnrollmentsController],
  providers: [TournamentEnrollmentsService],
  exports: [TournamentEnrollmentsService, TypeOrmModule],
})
export class TournamentEnrollmentsModule {}
