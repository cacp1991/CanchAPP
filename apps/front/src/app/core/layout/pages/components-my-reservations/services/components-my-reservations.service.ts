import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiCourt,
  ApiDiscipline,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../../core/auth/session.service';
import {
  MY_RESERVATIONS_BADGE_STYLES,
  MY_RESERVATIONS_COLORS,
  MY_RESERVATIONS_MIN_CANCEL_MINUTES,
  MY_RESERVATIONS_TEXTS,
} from '../consts/components-my-reservations.const';
import type {
  ReservationBadgeStyle,
  ReservationBannerState,
  ReservationCounts,
  ReservationFilter,
  ReservationItem,
} from '../interfaz/components-my-reservations.interfaz';

/**
 * Servicio conectado al backend NestJS para la página Mis Reservas (HU-11).
 */
@Injectable()
export class ComponentsMyReservationsService {
  private readonly api = inject(CanchappApiService);
  private readonly sessionService = inject(SessionService);

  readonly reservations = signal<ReservationItem[]>([]);
  readonly activeFilter = signal<ReservationFilter>('all');

  readonly filteredReservations = computed(() => {
    const filter = this.activeFilter();
    const list = this.reservations();
    if (filter === 'all') return list;
    return list.filter((item) => item.status === filter);
  });

  readonly counts = computed<ReservationCounts>(() => {
    const list = this.reservations();
    return {
      total: list.length,
      confirmed: list.filter((item) => item.status === 'Confirmada').length,
      pending: list.filter((item) => item.status === 'Pendiente de pago')
        .length,
      cancelled: list.filter((item) => item.status === 'Cancelada').length,
    };
  });

  /** Carga las reservas reales del usuario desde PostgreSQL (sin mocks). */
  async loadReservations(): Promise<void> {
    const userId = this.sessionService.currentUser()?.id;
    const { apiReservations, apiCourts, apiVenues, apiDisciplines } =
      await firstValueFrom(
        forkJoin({
          apiReservations: this.api.getReservations(
            userId ? { userId } : undefined,
          ),
          apiCourts: this.api.getCourts(),
          apiVenues: this.api.getVenues(),
          apiDisciplines: this.api.getDisciplines(),
        }),
      );

    const courtMap = new Map<string, ApiCourt>(apiCourts.map((c) => [c.id, c]));
    const venueMap = new Map<string, ApiVenue>(apiVenues.map((v) => [v.id, v]));
    const disciplineMap = new Map<string, ApiDiscipline>(
      apiDisciplines.map((d) => [d.id, d]),
    );

    const mapped: ReservationItem[] = apiReservations.map((res) => {
      const court = courtMap.get(res.court_id);
      const venue = court ? venueMap.get(court.venue_id) : undefined;
      const discipline = court
        ? disciplineMap.get(court.discipline_id)
        : undefined;
      const startHhmm = res.start_time.slice(0, 5);
      const timeNorm =
        res.start_time.length === 5 ? `${res.start_time}:00` : res.start_time;
      const startAt = new Date(`${res.booking_date}T${timeNorm}`);
      const minutesUntilStart = Number.isNaN(startAt.getTime())
        ? 0
        : Math.max(0, Math.round((startAt.getTime() - Date.now()) / 60000));

      return {
        id: res.id,
        code: res.code,
        discipline: discipline?.name ?? 'Deporte',
        venue: venue?.name ?? 'Sede',
        court: court?.name ?? 'Cancha',
        city: venue?.city,
        neighborhood: venue?.neighborhood,
        latitude: venue ? Number(venue.latitude) : undefined,
        longitude: venue ? Number(venue.longitude) : undefined,
        scheduleLabel: `${res.booking_date} a las ${startHhmm}`,
        priceCop: Number(res.total_cop),
        status: res.status,
        minutesUntilStart,
      };
    });

    this.reservations.set(mapped);
  }

  /** Indica si la reserva está pendiente de pago y puede pagarse en línea. */
  canPay(item: ReservationItem): boolean {
    return item.status === 'Pendiente de pago';
  }

  /** Completa el pago de una reserva pendiente y actualiza su estado a Confirmada. */
  async payReservation(id: string): Promise<{
    ok: boolean;
    banner: ReservationBannerState;
  }> {
    const target = this.reservations().find((item) => item.id === id);
    if (!target || !this.canPay(target)) {
      return {
        ok: false,
        banner: {
          title: 'Esta reserva no tiene un pago pendiente',
          detail: 'Solo se pueden pagar reservas en estado Pendiente de pago.',
          accentColor: MY_RESERVATIONS_COLORS.warningAccent,
          bgColor: MY_RESERVATIONS_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const pendingPayments = await firstValueFrom(
        this.api.getPayments({ reservationId: id, status: 'Pendiente' }),
      );
      const payment =
        pendingPayments[0] ??
        (await firstValueFrom(
          this.api.createPayment({
            reservation_id: id,
            amount_cop: target.priceCop,
            status: 'Pendiente',
            method: 'PSE',
          }),
        ));

      await firstValueFrom(
        this.api.markPaymentAsPaid(payment.id, `WEB-${Date.now()}`),
      );

      this.reservations.update((list) =>
        list.map((item) =>
          item.id === id ? { ...item, status: 'Confirmada' } : item,
        ),
      );

      return {
        ok: true,
        banner: {
          title: `Reserva confirmada (${target.code ?? target.id})`,
          detail: 'Pago aprobado y notificación generada en tu cuenta.',
          accentColor: MY_RESERVATIONS_COLORS.successAccent,
          bgColor: MY_RESERVATIONS_COLORS.successBg,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return {
        ok: false,
        banner: {
          title: 'No se pudo procesar el pago',
          detail:
            error instanceof HttpErrorResponse &&
            typeof error.error?.message === 'string'
              ? error.error.message
              : 'Intenta nuevamente en unos segundos.',
          accentColor: MY_RESERVATIONS_COLORS.warningAccent,
          bgColor: MY_RESERVATIONS_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }
  }

  /** Indica si la reserva cumple la regla temporal >= 120 min (CA-11.3) */
  canCancel(item: ReservationItem): boolean {
    return (
      item.status !== 'Cancelada' &&
      item.minutesUntilStart >= MY_RESERVATIONS_MIN_CANCEL_MINUTES
    );
  }

  /** Indica si la tarjeta muestra la fila inferior de regla y botón */
  showsFooter(item: ReservationItem): boolean {
    return item.status !== 'Cancelada';
  }

  /** Resuelve los colores del badge de estado */
  getBadgeStyle(item: ReservationItem): ReservationBadgeStyle {
    return MY_RESERVATIONS_BADGE_STYLES[item.status];
  }

  /** Formatea valores COP con separador por puntos: "$ 90.000" */
  formatPriceCop(amount: number): string {
    const formatted = Math.max(0, Math.round(amount))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `$ ${formatted}`;
  }

  /** Cancela una reserva contra PATCH /api/reservations/:id/cancel (CA-11.2, CA-11.4) */
  async cancelReservation(id: string): Promise<{
    ok: boolean;
    banner: ReservationBannerState;
  }> {
    const target = this.reservations().find((item) => item.id === id);
    if (!target || !this.canCancel(target)) {
      return {
        ok: false,
        banner: {
          title: MY_RESERVATIONS_TEXTS.cancelBlockedTitle,
          detail: MY_RESERVATIONS_TEXTS.cancelBlockedHint,
          accentColor: MY_RESERVATIONS_COLORS.warningAccent,
          bgColor: MY_RESERVATIONS_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const updated = await firstValueFrom(this.api.cancelReservation(id));
      this.reservations.update((list) =>
        list.map((item) =>
          item.id === id ? { ...item, status: updated.status } : item,
        ),
      );

      return {
        ok: true,
        banner: {
          title: `${MY_RESERVATIONS_TEXTS.cancelSuccessTitle} (${target.code ?? target.id})`,
          detail: MY_RESERVATIONS_TEXTS.cancelSuccessDetail,
          accentColor: MY_RESERVATIONS_COLORS.successAccent,
          bgColor: MY_RESERVATIONS_COLORS.successBg,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return {
        ok: false,
        banner: {
          title: MY_RESERVATIONS_TEXTS.cancelBlockedTitle,
          detail:
            error instanceof HttpErrorResponse &&
            typeof error.error?.message === 'string'
              ? error.error.message
              : MY_RESERVATIONS_TEXTS.cancelBlockedHint,
          accentColor: MY_RESERVATIONS_COLORS.warningAccent,
          bgColor: MY_RESERVATIONS_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }
  }
}
