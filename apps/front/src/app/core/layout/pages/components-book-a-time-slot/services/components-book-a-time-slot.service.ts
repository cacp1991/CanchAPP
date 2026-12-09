import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import type { ApiVenue } from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../../core/auth/session.service';
import {
  BOOKING_COLORS,
  BOOKING_DEFAULT_HOURS,
  BOOKING_TEXTS,
} from '../consts/components-book-a-time-slot.const';
import type {
  BookingBannerState,
  BookingConfirmationResult,
  BookingSummary,
  BookingVenueOption,
  TimeSlotOption,
} from '../interfaz/components-book-a-time-slot.interfaz';

/**
 * Servicio conectado al backend NestJS (courts, venues, reservations y payments)
 * para Reservar un horario (HU-10).
 */
@Injectable()
export class ComponentsBookATimeSlotService {
  private readonly api = inject(CanchappApiService);
  private readonly sessionService = inject(SessionService);

  readonly venues = signal<BookingVenueOption[]>([]);
  readonly selectedVenueId = signal<string>('');
  readonly selectedDate = signal<Date>(
    ComponentsBookATimeSlotService.stripTime(new Date()),
  );
  readonly selectedSlot = signal<string>('');
  readonly occupiedByKey = signal<Record<string, string[]>>({});

  readonly selectedVenue = computed<BookingVenueOption | null>(
    () =>
      this.venues().find((v) => v.id === this.selectedVenueId()) ??
      this.venues()[0] ??
      null,
  );

  readonly selectedDateIso = computed(() =>
    this.formatDateIso(this.selectedDate()),
  );

  readonly slots = computed<TimeSlotOption[]>(() =>
    this.getSlotsFor(this.selectedVenueId(), this.selectedDateIso()),
  );

  readonly summary = computed<BookingSummary>(() => {
    const venue = this.selectedVenue();
    return {
      venue: venue?.venue ?? BOOKING_TEXTS.emptyVenueName,
      court: venue?.court ?? BOOKING_TEXTS.emptyCourtName,
      dateIso: this.selectedDateIso(),
      time: this.selectedSlot() || '--:--',
      priceFormatted: this.formatPriceCop(venue?.priceCop ?? 0),
    };
  });

  /** Validador que bloquea fechas anteriores al día actual (CA-10.2) */
  static notPastDateValidator(referenceDate?: Date): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const parsed = ComponentsBookATimeSlotService.parseDate(control.value);
      if (!parsed) return null;
      const today = ComponentsBookATimeSlotService.stripTime(
        referenceDate ?? new Date(),
      );
      const candidate = ComponentsBookATimeSlotService.stripTime(parsed);
      return candidate.getTime() >= today.getTime() ? null : { pastDate: true };
    };
  }

  private static parseDate(value: unknown): Date | null {
    if (!value) return null;
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return null;
      const d = new Date(`${trimmed}T00:00:00`);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  private static stripTime(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /** Carga escenarios reales desde GET /api/courts y GET /api/venues (autosembrando si está vacío). */
  async loadVenuesAndCourts(preselectedCourtId?: string): Promise<void> {
    let { courts, apiVenues } = await firstValueFrom(
      forkJoin({
        courts: this.api.getCourts({ active: true }),
        apiVenues: this.api.getVenues(),
      }),
    );

    if (
      (courts.length === 0 || apiVenues.length === 0) &&
      typeof this.api.bootstrapDemoData === 'function'
    ) {
      try {
        await firstValueFrom(this.api.bootstrapDemoData({ forceMore: false }));
        const reloaded = await firstValueFrom(
          forkJoin({
            courts: this.api.getCourts({ active: true }),
            apiVenues: this.api.getVenues(),
          }),
        );
        courts = reloaded.courts;
        apiVenues = reloaded.apiVenues;
      } catch {
        // Continúa con lo disponible si falla el autosembrado
      }
    }
    const venueMap = new Map<string, ApiVenue>(apiVenues.map((v) => [v.id, v]));

    const mapped: BookingVenueOption[] = courts.map((court) => {
      const venue = venueMap.get(court.venue_id);
      const price = Number(court.hourly_rate_cop);
      const venueName = venue?.name ?? court.name;
      return {
        id: court.id,
        venueId: court.venue_id,
        label: `${venueName} — ${court.name} (${this.formatPriceCop(price)})`,
        venue: venueName,
        court: court.name,
        priceCop: price,
        openTime: court.open_time.slice(0, 5),
        closeTime: court.close_time.slice(0, 5),
      };
    });

    this.venues.set(mapped);
    const preferred =
      mapped.find((v) => v.id === preselectedCourtId)?.id ??
      mapped[0]?.id ??
      '';
    if (preferred) {
      this.selectedVenueId.set(preferred);
      await this.loadOccupiedSlots(preferred, this.selectedDateIso());
      this.selectFirstFreeSlot();
    }
  }

  /** Consulta franjas ocupadas reales en GET /api/reservations. */
  async loadOccupiedSlots(
    courtId: string = this.selectedVenueId(),
    dateIso: string = this.selectedDateIso(),
  ): Promise<void> {
    if (!courtId) return;
    const rows = await firstValueFrom(
      this.api.getReservations({ courtId, bookingDate: dateIso }),
    );
    const occupied = rows
      .filter((r) => r.status !== 'Cancelada')
      .map((r) => r.start_time.slice(0, 5));
    const key = `${courtId}::${dateIso}`;
    this.occupiedByKey.update((map) => ({
      ...map,
      [key]: occupied,
    }));
  }

  /** Fecha actual en formato YYYY-MM-DD para [minDate] de p-datepicker */
  getTodayIso(referenceDate?: Date): string {
    return this.formatDateIso(referenceDate ?? new Date());
  }

  /** Convierte Date o string a formato YYYY-MM-DD */
  formatDateIso(value: Date | string): string {
    const parsed =
      value instanceof Date
        ? value
        : (ComponentsBookATimeSlotService.parseDate(value) ?? new Date());
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  /** Formatea valores COP con separador por puntos: "$ 90.000" */
  formatPriceCop(amount: number): string {
    const formatted = Math.max(0, Math.round(amount))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `$ ${formatted}`;
  }

  /** Genera las franjas horarias entre open_time y close_time marcando las ocupadas */
  getSlotsFor(venueId: string, dateIso: string): TimeSlotOption[] {
    const key = `${venueId}::${dateIso}`;
    const occupiedSet = new Set(this.occupiedByKey()[key] ?? []);
    const court = this.venues().find((v) => v.id === venueId);
    const hours = this.buildHoursRange(court?.openTime, court?.closeTime);

    return hours.map((hour) => {
      const occupied = occupiedSet.has(hour);
      return {
        label: hour,
        value: hour,
        disabled: occupied,
        sublabel: occupied ? BOOKING_TEXTS.occupiedSublabel : undefined,
      };
    });
  }

  /** Selecciona una franja horaria validando disponibilidad real (CA-10.3) */
  selectSlot(hour: string): {
    accepted: boolean;
    collisionBanner: BookingBannerState | null;
  } {
    const target = this.slots().find((s) => s.value === hour);
    if (!target || target.disabled) {
      return {
        accepted: false,
        collisionBanner: {
          title: BOOKING_TEXTS.collisionTitle,
          detail: '',
          accentColor: BOOKING_COLORS.warningAccent,
          bgColor: BOOKING_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    this.selectedSlot.set(hour);
    return { accepted: true, collisionBanner: null };
  }

  /** Preselecciona escenario por ID si existe */
  selectVenue(venueId: string): void {
    const exists = this.venues().some((v) => v.id === venueId);
    if (exists) {
      this.selectedVenueId.set(venueId);
      this.selectFirstFreeSlot();
    }
  }

  /** Actualiza la fecha seleccionada */
  setDate(dateValue: Date | string): void {
    const parsed = ComponentsBookATimeSlotService.parseDate(dateValue);
    if (parsed) {
      this.selectedDate.set(ComponentsBookATimeSlotService.stripTime(parsed));
    }
  }

  /** Confirma la reserva en PostgreSQL (POST /api/reservations + POST /api/payments) */
  async confirmBooking(): Promise<BookingConfirmationResult> {
    const today = ComponentsBookATimeSlotService.stripTime(new Date());
    const chosen = ComponentsBookATimeSlotService.stripTime(
      this.selectedDate(),
    );
    if (chosen.getTime() < today.getTime()) {
      return {
        ok: false,
        banner: {
          title: BOOKING_TEXTS.pastDateTitle,
          detail: BOOKING_TEXTS.pastDateDetail,
          accentColor: BOOKING_COLORS.errorAccent,
          bgColor: BOOKING_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }

    const user = this.sessionService.currentUser();
    if (!user) {
      return {
        ok: false,
        banner: {
          title: BOOKING_TEXTS.authRequiredTitle,
          detail: BOOKING_TEXTS.authRequiredDetail,
          accentColor: BOOKING_COLORS.warningAccent,
          bgColor: BOOKING_COLORS.warningBg,
          icon: 'pi pi-lock',
        },
      };
    }

    const hour = this.selectedSlot();
    const slotObj = this.slots().find((s) => s.value === hour);
    const venue = this.selectedVenue();
    if (!hour || !slotObj || !venue) {
      return {
        ok: false,
        banner: {
          title: BOOKING_TEXTS.missingSlotTitle,
          detail: BOOKING_TEXTS.missingSlotDetail,
          accentColor: BOOKING_COLORS.warningAccent,
          bgColor: BOOKING_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    if (slotObj.disabled) {
      return {
        ok: false,
        collision: true,
        banner: {
          title: BOOKING_TEXTS.collisionTitle,
          detail: '',
          accentColor: BOOKING_COLORS.warningAccent,
          bgColor: BOOKING_COLORS.warningBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    const endTime = this.computeEndTime(hour);
    try {
      const created = await firstValueFrom(
        this.api.createReservation({
          user_id: user.id,
          court_id: venue.id,
          booking_date: this.selectedDateIso(),
          start_time: hour,
          end_time: endTime,
          total_cop: venue.priceCop,
          status: 'Pendiente de pago',
        }),
      );
      await firstValueFrom(
        this.api.createPayment({
          reservation_id: created.id,
          amount_cop: venue.priceCop,
          status: 'Pendiente',
        }),
      );
      await this.loadOccupiedSlots(venue.id, this.selectedDateIso());
      this.selectFirstFreeSlot();

      return {
        ok: true,
        banner: {
          title: BOOKING_TEXTS.confirmedTitle,
          detail: `Código ${created.code}`,
          accentColor: BOOKING_COLORS.successAccent,
          bgColor: BOOKING_COLORS.successBg,
          icon: 'pi pi-check-circle',
          actionLabel: BOOKING_TEXTS.viewMyReservations,
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        await this.loadOccupiedSlots(venue.id, this.selectedDateIso());
        return {
          ok: false,
          collision: true,
          banner: {
            title: BOOKING_TEXTS.collisionTitle,
            detail: '',
            accentColor: BOOKING_COLORS.warningAccent,
            bgColor: BOOKING_COLORS.warningBg,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }
      return {
        ok: false,
        banner: {
          title: 'Error al confirmar la reserva',
          detail:
            error instanceof HttpErrorResponse &&
            typeof error.error?.message === 'string'
              ? error.error.message
              : 'No se pudo conectar con el servidor de reservas.',
          accentColor: BOOKING_COLORS.errorAccent,
          bgColor: BOOKING_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }
  }

  private selectFirstFreeSlot(): void {
    const current = this.selectedSlot();
    const stillFree = this.slots().some(
      (s) => s.value === current && !s.disabled,
    );
    if (!stillFree) {
      const firstFree = this.slots().find((s) => !s.disabled)?.value ?? '';
      this.selectedSlot.set(firstFree);
    }
  }

  private buildHoursRange(openTime?: string, closeTime?: string): string[] {
    if (!openTime || !closeTime) {
      return BOOKING_DEFAULT_HOURS;
    }
    const startHour = Number(openTime.split(':')[0]);
    const endHour = Number(closeTime.split(':')[0]);
    if (
      !Number.isInteger(startHour) ||
      !Number.isInteger(endHour) ||
      startHour >= endHour
    ) {
      return BOOKING_DEFAULT_HOURS;
    }
    const hours: string[] = [];
    for (let h = startHour; h < endHour; h += 1) {
      hours.push(`${String(h).padStart(2, '0')}:00`);
    }
    return hours.length > 0 ? hours : BOOKING_DEFAULT_HOURS;
  }

  private computeEndTime(startHour: string): string {
    const h = Number(startHour.split(':')[0]);
    const nextHour = Number.isInteger(h) ? Math.min(23, h + 1) : 23;
    return `${String(nextHour).padStart(2, '0')}:00`;
  }
}
