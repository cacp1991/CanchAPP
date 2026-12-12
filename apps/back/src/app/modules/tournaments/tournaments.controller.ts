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
import { parsePaginationQuery } from '../../common/utils/pagination.util';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';
import { Tournament, TournamentStatus } from './entities/tournament.entity';
import { TournamentsService } from './tournaments.service';

@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  findAll(
    @Query('disciplineId') disciplineId?: string,
    @Query('venueId') venueId?: string,
    @Query('status') status?: TournamentStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<Tournament[]> {
    return this.tournamentsService.findAll({
      disciplineId,
      venueId,
      status,
      ...parsePaginationQuery(page, limit),
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Tournament> {
    return this.tournamentsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateTournamentDto): Promise<Tournament> {
    return this.tournamentsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateTournamentDto,
  ): Promise<Tournament> {
    return this.tournamentsService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.tournamentsService.remove(id);
  }
}
