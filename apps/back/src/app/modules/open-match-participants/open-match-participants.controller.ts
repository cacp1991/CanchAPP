import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CreateOpenMatchParticipantDto } from './dto/create-open-match-participant.dto';
import { UpdateOpenMatchParticipantDto } from './dto/update-open-match-participant.dto';
import { OpenMatchParticipant } from './entities/open-match-participant.entity';
import { OpenMatchParticipantsService } from './open-match-participants.service';

@Controller('open-match-participants')
export class OpenMatchParticipantsController {
  constructor(
    private readonly openMatchParticipantsService: OpenMatchParticipantsService,
  ) {}

  @Get()
  findAll(
    @Query('matchId') matchId?: string,
    @Query('userId') userId?: string,
  ): Promise<OpenMatchParticipant[]> {
    return this.openMatchParticipantsService.findAll(matchId, userId);
  }

  @Get(':matchId/:userId')
  findOne(
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<OpenMatchParticipant> {
    return this.openMatchParticipantsService.findOne(matchId, userId);
  }

  @Post()
  create(
    @Body() data: CreateOpenMatchParticipantDto,
  ): Promise<OpenMatchParticipant> {
    return this.openMatchParticipantsService.create(data);
  }

  @Put(':matchId/:userId')
  update(
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() data: UpdateOpenMatchParticipantDto,
  ): Promise<OpenMatchParticipant> {
    return this.openMatchParticipantsService.update(matchId, userId, data);
  }

  @Delete(':matchId/:userId')
  remove(
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    return this.openMatchParticipantsService.remove(matchId, userId);
  }
}
