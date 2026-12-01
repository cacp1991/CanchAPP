import { computed, Injectable, signal } from '@angular/core';
import { AppNotification, NotificationType } from '../models';

const now = Date.now();

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    type: 'reserva_confirmada',
    title: '¡Reserva confirmada!',
    message: 'Pádel en Zona T, hoy 19:00',
    relativeTime: 'Hace 5 min',
    createdAt: now - 5 * 60 * 1000,
    read: false,
  },
  {
    id: 'notif-2',
    type: 'pago_pendiente',
    title: 'Pago pendiente',
    message: 'Completa el pago de tu cancha F5 antes de las 18:00',
    relativeTime: 'Hace 1 h',
    createdAt: now - 60 * 60 * 1000,
    read: false,
  },
  {
    id: 'notif-3',
    type: 'promocion',
    title: 'PRIME: 25% OFF',
    message: 'Swing Lab Golf tiene descuento este fin de semana',
    relativeTime: 'Ayer',
    createdAt: now - 24 * 60 * 60 * 1000,
    read: true,
  },
  {
    id: 'notif-4',
    type: 'torneo',
    title: 'Faltan 3 días',
    message: 'Open Tenis Usaquén comienza el 22 Nov',
    relativeTime: 'Ayer',
    createdAt: now - 28 * 60 * 60 * 1000,
    read: true,
  },
];

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly _notifications = signal<AppNotification[]>(
    INITIAL_NOTIFICATIONS,
  );

  readonly notifications = computed(() =>
    [...this._notifications()].sort((a, b) => b.createdAt - a.createdAt),
  );

  readonly unreadCount = computed(
    () => this._notifications().filter((item) => !item.read).length,
  );

  pushNotification(
    type: NotificationType,
    title: string,
    message: string,
  ): void {
    const entry: AppNotification = {
      id: `notif-${Date.now()}`,
      type,
      title,
      message,
      relativeTime: 'Justo ahora',
      createdAt: Date.now(),
      read: false,
    };
    this._notifications.update((list) => [entry, ...list]);
  }

  markAllRead(): void {
    this._notifications.update((list) =>
      list.map((item) => ({ ...item, read: true })),
    );
  }
}
