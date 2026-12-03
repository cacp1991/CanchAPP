import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OpenMatch } from '../open-matches/entities/open-match.entity';
import { OpenMatchParticipant } from './entities/open-match-participant.entity';
import { OpenMatchParticipantsController } from './open-match-participants.controller';
import { OpenMatchParticipantsService } from './open-match-participants.service';

@Module({
  imports: [TypeOrmModule.forFeature([OpenMatchParticipant, OpenMatch])],
  controllers: [OpenMatchParticipantsController],
  providers: [OpenMatchParticipantsService],
  exports: [OpenMatchParticipantsService, TypeOrmModule],
})
export class OpenMatchParticipantsModule {}
