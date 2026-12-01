import { inject, Injectable, signal } from '@angular/core';
import { Booking, Court, TimeSlot } from '../models';
import { NotificationService } from './notification.service';

const BASE_SLOTS = [
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
];
const PRE_OCCUPIED_SLOTS = new Set(['16:00', '20:00']);
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function formatDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatHour(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:00`;
}

function buildInitialBookings(): Booking[] {
  const now = new Date();
  const inTwoDays = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  inTwoDays.setHours(19, 0, 0, 0);

  const withinOneHour = new Date(now.getTime() + 55 * 60 * 1000);
  const inThreeDays = new Date(now.getTime() + 72 * 60 * 60 * 1000);
  inThreeDays.setHours(20, 0, 0, 0);

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  yesterday.setHours(18, 0, 0, 0);

  return [
    {
      id: 'res-1',
      courtId: 'court-1',
      courtName: 'Cancha 2 Cubierta',
      venueName: 'Pádel Club Zona T',
      disciplineId: 'padel',
      disciplineName: 'Pádel',
      date: formatDateIso(inTwoDays),
      time: '19:00',
      price: 90000,
      status: 'Confirmada',
      startDateTimeIso: inTwoDays.toISOString(),
    },
    {
      id: 'res-2',
      courtId: 'court-2',
      courtName: 'Cancha Sintética F5 Norte',
      venueName: 'Golazo F5 Chicó',
      disciplineId: 'futbol',
      disciplineName: 'Fútbol',
      date: formatDateIso(inThreeDays),
      time: '20:00',
      price: 130000,
      status: 'Pendiente de pago',
      startDateTimeIso: inThreeDays.toISOString(),
    },
    {
      id: 'res-3',
      courtId: 'court-3',
      courtName: 'Pista Central Arcilla',
      venueName: 'Arena Usaquén',
      disciplineId: 'tenis',
      disciplineName: 'Tenis',
      date: formatDateIso(withinOneHour),
      time: formatHour(withinOneHour),
      price: 85000,
      status: 'Confirmada',
      startDateTimeIso: withinOneHour.toISOString(),
    },
    {
      id: 'res-4',
      courtId: 'court-5',
      courtName: 'Cabina TrackMan Pro',
      venueName: 'Swing Lab Golf',
      disciplineId: 'simulador-golf',
      disciplineName: 'Simulador de golf',
      date: formatDateIso(yesterday),
      time: '18:00',
      price: 150000,
      status: 'Cancelada',
      startDateTimeIso: yesterday.toISOString(),
    },
  ];
}

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  private readonly notificationService = inject(NotificationService);
  private readonly _bookings = signal<Booking[]>(buildInitialBookings());
  private readonly _collisionTriggeredKeys = signal<Set<string>>(new Set());

  readonly bookings = this._bookings.asReadonly();

  getSlotsForCourtAndDate(courtId: string, date: string): TimeSlot[] {
    const activeTaken = new Set(
      this._bookings()
        .filter(
          (item) =>
            item.courtId === courtId &&
            item.date === date &&
            item.status !== 'Cancelada',
        )
        .map((item) => item.time),
    );
    const collisions = this._collisionTriggeredKeys();

    return BASE_SLOTS.map((time) => {
      const collisionKey = `${courtId}|${date}|${time}`;
      const isOccupied =
        PRE_OCCUPIED_SLOTS.has(time) ||
        activeTaken.has(time) ||
        collisions.has(collisionKey);
      return {
        time,
        available: !isOccupied,
        simulatedCollision: time === '22:00' && !collisions.has(collisionKey),
      };
    });
  }

  createBooking(
    court: Court,
    date: string,
    time: string,
  ): { ok: boolean; message: string; booking?: Booking } {
    const collisionKey = `${court.id}|${date}|${time}`;
    const alreadyBooked = this._bookings().some(
      (item) =>
        item.courtId === court.id &&
        item.date === date &&
        item.time === time &&
        item.status !== 'Cancelada',
    );

    if (
      PRE_OCCUPIED_SLOTS.has(time) ||
      alreadyBooked ||
      this._collisionTriggeredKeys().has(collisionKey)
    ) {
      return {
        ok: false,
        message: 'Este horario ya fue reservado. Elige otro',
      };
    }

    if (time === '22:00') {
      this._collisionTriggeredKeys.update((prev) => {
        const next = new Set(prev);
        next.add(collisionKey);
        return next;
      });
      return {
        ok: false,
        message: 'Este horario ya fue reservado. Elige otro',
      };
    }

    const start = new Date(`${date}T${time}:00`);
    const created: Booking = {
      id: `res-${Date.now()}`,
      courtId: court.id,
      courtName: court.name,
      venueName: court.venueName,
      disciplineId: court.disciplineId,
      disciplineName: court.disciplineName,
      date,
      time,
      price: court.pricePerHour,
      status: 'Confirmada',
      startDateTimeIso: start.toISOString(),
    };

    this._bookings.update((list) => [created, ...list]);
    this.notificationService.pushNotification(
      'reserva_confirmada',
      '¡Reserva confirmada!',
      `${court.disciplineName} en ${court.venueName}, ${date} ${time}`,
    );

    return {
      ok: true,
      message: '¡Reserva confirmada!',
      booking: created,
    };
  }

  canCancel(booking: Booking, referenceNow = Date.now()): boolean {
    if (booking.status === 'Cancelada') {
      return false;
    }
    const startMs = new Date(booking.startDateTimeIso).getTime();
    return startMs - referenceNow >= TWO_HOURS_MS;
  }

  cancelBooking(bookingId: string): boolean {
    const target = this._bookings().find((item) => item.id === bookingId);
    if (!target || !this.canCancel(target)) {
      return false;
    }
    this._bookings.update((list) =>
      list.map((item) =>
        item.id === bookingId ? { ...item, status: 'Cancelada' } : item,
      ),
    );
    return true;
  }
}
