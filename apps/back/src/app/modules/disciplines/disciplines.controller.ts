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
import { DisciplinesService } from './disciplines.service';
import { CreateDisciplineDto } from './dto/create-discipline.dto';
import { UpdateDisciplineDto } from './dto/update-discipline.dto';
import { Discipline } from './entities/discipline.entity';

@Controller('disciplines')
export class DisciplinesController {
  constructor(private readonly disciplinesService: DisciplinesService) {}

  @Get()
  findAll(@Query('active') active?: string): Promise<Discipline[]> {
    const activeFilter =
      active === undefined ? undefined : active.toLowerCase() === 'true';
    return this.disciplinesService.findAll(activeFilter);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Discipline> {
    return this.disciplinesService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateDisciplineDto): Promise<Discipline> {
    return this.disciplinesService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateDisciplineDto,
  ): Promise<Discipline> {
    return this.disciplinesService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.disciplinesService.remove(id);
  }
}
