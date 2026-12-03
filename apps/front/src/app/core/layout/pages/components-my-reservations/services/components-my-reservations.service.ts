import { computed, Injectable, signal } from '@angular/core';
import {
  MY_RESERVATIONS_BADGE_STYLES,
  MY_RESERVATIONS_COLORS,
  MY_RESERVATIONS_INITIAL_DATA,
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
 * Servicio de lógica de negocio para la página Mis Reservas (HU-11).
 * Gestiona el listado de reservas, regla temporal de 2 horas (CA-11.3),
 * cancelación con liberación de franja (CA-11.4) y filtros por estado.
 */
@Injectable()
export class ComponentsMyReservationsService {
  readonly reservations = signal<ReservationItem[]>(
    MY_RESERVATIONS_INITIAL_DATA.map((item) => ({ ...item })),
  );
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

  /** Cancela una reserva si cumple >= 2h de antelación (CA-11.2, CA-11.4) */
  cancelReservation(id: string): {
    ok: boolean;
    banner: ReservationBannerState;
  } {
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

    this.reservations.update((list) =>
      list.map((item) =>
        item.id === id ? { ...item, status: 'Cancelada' } : item,
      ),
    );

    return {
      ok: true,
      banner: {
        title: `${MY_RESERVATIONS_TEXTS.cancelSuccessTitle} (${target.id})`,
        detail: MY_RESERVATIONS_TEXTS.cancelSuccessDetail,
        accentColor: MY_RESERVATIONS_COLORS.successAccent,
        bgColor: MY_RESERVATIONS_COLORS.successBg,
        icon: 'pi pi-check-circle',
      },
    };
  }

  /** Agrega una nueva reserva rápida al confirmar "+ Nueva" */
  createQuickReservation(): {
    ok: boolean;
    banner: ReservationBannerState;
    item: ReservationItem;
  } {
    const nextNumber = 901 + this.reservations().length;
    const item: ReservationItem = {
      id: `RES-${nextNumber}`,
      discipline: 'Pádel',
      venue: 'Pádel Club Zona T',
      court: 'Cancha 3 Cristal',
      scheduleLabel: 'Mañana a las 18:00',
      priceCop: 95000,
      status: 'Confirmada',
      minutesUntilStart: 1440,
    };

    this.reservations.update((list) => [item, ...list]);

    return {
      ok: true,
      item,
      banner: {
        title: MY_RESERVATIONS_TEXTS.newSuccessTitle,
        detail: `${item.id} · ${MY_RESERVATIONS_TEXTS.newSuccessDetail}`,
        accentColor: MY_RESERVATIONS_COLORS.successAccent,
        bgColor: MY_RESERVATIONS_COLORS.successBg,
        icon: 'pi pi-check-circle',
      },
    };
  }
}
