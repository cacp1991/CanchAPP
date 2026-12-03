import {
  NotificationCategory,
  NotificationSeverity,
} from '../entities/notification.entity';

export class CreateNotificationDto {
  user_id!: string;
  category!: NotificationCategory;
  severity?: NotificationSeverity;
  title!: string;
  detail!: string;
  reservation_id?: string | null;
  tournament_id?: string | null;
  is_read?: boolean;
}
