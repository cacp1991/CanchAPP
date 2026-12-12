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
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './entities/notification.entity';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findAll(
    @Query('userId') userId?: string,
    @Query('unreadOnly') unreadOnly?: string,
  ): Promise<Notification[]> {
    return this.notificationsService.findAll(
      userId,
      unreadOnly?.toLowerCase() === 'true',
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Notification> {
    return this.notificationsService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateNotificationDto): Promise<Notification> {
    return this.notificationsService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateNotificationDto,
  ): Promise<Notification> {
    return this.notificationsService.update(id, data);
  }

  @Patch(':id/read')
  markAsRead(@Param('id', ParseUUIDPipe) id: string): Promise<Notification> {
    return this.notificationsService.markAsRead(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.notificationsService.remove(id);
  }
}
