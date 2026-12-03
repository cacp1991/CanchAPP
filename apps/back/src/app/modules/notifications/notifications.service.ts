import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  findAll(userId?: string, unreadOnly?: boolean): Promise<Notification[]> {
    const where: FindOptionsWhere<Notification> = {};
    if (userId) where.user_id = userId;
    if (unreadOnly) where.is_read = false;
    return this.notificationRepository.find({
      where,
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Notification> {
    const notification = await this.notificationRepository.findOneBy({ id });
    if (!notification) {
      throw new NotFoundException(`Notificación con id ${id} no encontrada`);
    }
    return notification;
  }

  create(data: CreateNotificationDto): Promise<Notification> {
    if (!data.title?.trim() || !data.detail?.trim()) {
      throw new BadRequestException(
        'El título y detalle de la notificación son obligatorios',
      );
    }

    const notification = this.notificationRepository.create({
      ...data,
      title: data.title.trim(),
      detail: data.detail.trim(),
      severity: data.severity ?? 'info',
      reservation_id: data.reservation_id ?? null,
      tournament_id: data.tournament_id ?? null,
      is_read: data.is_read ?? false,
    });
    return this.notificationRepository.save(notification);
  }

  async update(id: string, data: UpdateNotificationDto): Promise<Notification> {
    const existing = await this.findOne(id);
    const merged = this.notificationRepository.merge(existing, data);
    return this.notificationRepository.save(merged);
  }

  async markAsRead(id: string): Promise<Notification> {
    const notification = await this.findOne(id);
    notification.is_read = true;
    return this.notificationRepository.save(notification);
  }

  async remove(id: string): Promise<void> {
    const result = await this.notificationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Notificación con id ${id} no encontrada`);
    }
  }
}
