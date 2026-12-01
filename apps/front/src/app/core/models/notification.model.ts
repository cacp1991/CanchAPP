export type NotificationType =
  'reserva_confirmada' | 'pago_pendiente' | 'promocion' | 'torneo';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  relativeTime: string;
  createdAt: number;
  read: boolean;
}
