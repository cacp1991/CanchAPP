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
import { CreateTournamentEnrollmentDto } from './dto/create-tournament-enrollment.dto';
import { UpdateTournamentEnrollmentDto } from './dto/update-tournament-enrollment.dto';
import { TournamentEnrollment } from './entities/tournament-enrollment.entity';
import { TournamentEnrollmentsService } from './tournament-enrollments.service';

@Controller('tournament-enrollments')
export class TournamentEnrollmentsController {
  constructor(
    private readonly tournamentEnrollmentsService: TournamentEnrollmentsService,
  ) {}

  @Get()
  findAll(
    @Query('tournamentId') tournamentId?: string,
    @Query('userId') userId?: string,
  ): Promise<TournamentEnrollment[]> {
    return this.tournamentEnrollmentsService.findAll(tournamentId, userId);
  }

  @Get(':tournamentId/:userId')
  findOne(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<TournamentEnrollment> {
    return this.tournamentEnrollmentsService.findOne(tournamentId, userId);
  }

  @Post()
  create(
    @Body() data: CreateTournamentEnrollmentDto,
  ): Promise<TournamentEnrollment> {
    return this.tournamentEnrollmentsService.create(data);
  }

  @Put(':tournamentId/:userId')
  update(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() data: UpdateTournamentEnrollmentDto,
  ): Promise<TournamentEnrollment> {
    return this.tournamentEnrollmentsService.update(
      tournamentId,
      userId,
      data,
    );
  }

  @Delete(':tournamentId/:userId')
  remove(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    return this.tournamentEnrollmentsService.remove(tournamentId, userId);
  }
}
