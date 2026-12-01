import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationType } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import {
  IconComponent,
  IconName,
} from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.css',
})
export class NotificationsPageComponent {
  protected readonly notificationService = inject(NotificationService);

  protected iconFor(type: NotificationType): IconName {
    switch (type) {
      case 'reserva_confirmada':
        return 'check-circle';
      case 'pago_pendiente':
        return 'alert-triangle';
      case 'promocion':
        return 'star';
      case 'torneo':
        return 'trophy';
    }
  }
}
