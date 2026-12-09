import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CreateUserLocationDto } from './dto/create-user-location.dto';
import { UpdateUserLocationDto } from './dto/update-user-location.dto';
import { UserLocation } from './entities/user-location.entity';
import { UserLocationsService } from './user-locations.service';

@Controller('user-locations')
export class UserLocationsController {
  constructor(private readonly locationsService: UserLocationsService) {}

  @Get()
  findAll(@Query('userId') userId?: string): Promise<UserLocation[]> {
    return this.locationsService.findAll(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UserLocation> {
    return this.locationsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateUserLocationDto): Promise<UserLocation> {
    return this.locationsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateUserLocationDto,
  ): Promise<UserLocation> {
    return this.locationsService.update(id, data);
  }

  @Patch(':id/default')
  setDefault(@Param('id', ParseUUIDPipe) id: string): Promise<UserLocation> {
    return this.locationsService.setDefault(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.locationsService.remove(id);
  }
}
