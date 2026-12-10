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
import { CourtsService } from './courts.service';
import { CreateCourtDto } from './dto/create-court.dto';
import { UpdateCourtDto } from './dto/update-court.dto';
import { Court } from './entities/court.entity';

@Controller('courts')
export class CourtsController {
  constructor(private readonly courtsService: CourtsService) {}

  @Get()
  findAll(
    @Query('venueId') venueId?: string,
    @Query('disciplineId') disciplineId?: string,
    @Query('active') active?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<Court[]> {
    return this.courtsService.findAll({
      venueId,
      disciplineId,
      active:
        active === undefined ? undefined : active.toLowerCase() === 'true',
      ...parsePaginationQuery(page, limit),
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Court> {
    return this.courtsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateCourtDto): Promise<Court> {
    return this.courtsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateCourtDto,
  ): Promise<Court> {
    return this.courtsService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.courtsService.remove(id);
  }
}
