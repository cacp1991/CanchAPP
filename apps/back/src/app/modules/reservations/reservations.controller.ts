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
import { parsePaginationQuery } from '../../common/utils/pagination.util';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get()
  findAll(
    @Query('userId') userId?: string,
    @Query('courtId') courtId?: string,
    @Query('status') status?: ReservationStatus,
    @Query('bookingDate') bookingDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<Reservation[]> {
    return this.reservationsService.findAll({
      userId,
      courtId,
      status,
      bookingDate,
      ...parsePaginationQuery(page, limit),
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Reservation> {
    return this.reservationsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateReservationDto): Promise<Reservation> {
    return this.reservationsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateReservationDto,
  ): Promise<Reservation> {
    return this.reservationsService.update(id, data);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string): Promise<Reservation> {
    return this.reservationsService.cancel(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.reservationsService.remove(id);
  }
}
