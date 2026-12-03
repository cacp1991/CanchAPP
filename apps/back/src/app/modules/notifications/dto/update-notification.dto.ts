import {
  NotificationCategory,
  NotificationSeverity,
} from '../entities/notification.entity';

export class UpdateNotificationDto {
  category?: NotificationCategory;
  severity?: NotificationSeverity;
  title?: string;
  detail?: string;
  reservation_id?: string | null;
  tournament_id?: string | null;
  is_read?: boolean;
}
