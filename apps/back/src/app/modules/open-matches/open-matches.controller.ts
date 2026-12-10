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
import { CreateOpenMatchDto } from './dto/create-open-match.dto';
import { UpdateOpenMatchDto } from './dto/update-open-match.dto';
import {
  OpenMatch,
  OpenMatchSkillLevel,
  OpenMatchStatus,
} from './entities/open-match.entity';
import { OpenMatchesService } from './open-matches.service';

@Controller('open-matches')
export class OpenMatchesController {
  constructor(private readonly openMatchesService: OpenMatchesService) {}

  @Get()
  findAll(
    @Query('disciplineId') disciplineId?: string,
    @Query('skillLevel') skillLevel?: OpenMatchSkillLevel,
    @Query('status') status?: OpenMatchStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<OpenMatch[]> {
    return this.openMatchesService.findAll({
      disciplineId,
      skillLevel,
      status,
      ...parsePaginationQuery(page, limit),
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<OpenMatch> {
    return this.openMatchesService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateOpenMatchDto): Promise<OpenMatch> {
    return this.openMatchesService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateOpenMatchDto,
  ): Promise<OpenMatch> {
    return this.openMatchesService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.openMatchesService.remove(id);
  }
}
