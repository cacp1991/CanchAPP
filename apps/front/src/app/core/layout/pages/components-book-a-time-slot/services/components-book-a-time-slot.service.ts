import { computed, Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import {
  BOOKING_BASE_HOURS,
  BOOKING_COLLISION_SIMULATED_HOUR,
  BOOKING_COLORS,
  BOOKING_INITIAL_OCCUPIED,
  BOOKING_TEXTS,
  BOOKING_VENUES,
} from '../consts/components-book-a-time-slot.const';
import type {
  BookingBannerState,
  BookingConfirmationResult,
  BookingSummary,
  BookingVenueOption,
  TimeSlotOption,
} from '../interfaz/components-book-a-time-slot.interfaz';

/**
 * Servicio de lógica para Reservar un horario (HU-10).
 * Controla fechas válidas (CA-10.2), disponibilidad de franjas (CA-10.1),
 * prevención de colisiones/duplicados (CA-10.3), cálculo de resumen (CA-10.4)
 * y confirmación de reserva (CA-10.5).
 */
@Injectable()
export class ComponentsBookATimeSlotService {
  readonly selectedVenueId = signal<string>(BOOKING_VENUES[0].id);
  readonly selectedDate = signal<Date>(
    ComponentsBookATimeSlotService.stripTime(new Date()),
  );
  readonly selectedSlot = signal<string>('19:00');
  readonly occupiedByKey = signal<Record<string, string[]>>({});

  readonly selectedVenue = computed<BookingVenueOption>(
    () =>
      BOOKING_VENUES.find((v) => v.id === this.selectedVenueId()) ??
      BOOKING_VENUES[0],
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
      venue: venue.venue,
      court: venue.court,
      dateIso: this.selectedDateIso(),
      time: this.selectedSlot() || '--:--',
      priceFormatted: this.formatPriceCop(venue.priceCop),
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

  /** Obtiene las franjas horarias marcando las ocupadas según sede y fecha */
  getSlotsFor(venueId: string, dateIso: string): TimeSlotOption[] {
    const key = `${venueId}::${dateIso}`;
    const customOccupied = this.occupiedByKey()[key] ?? [];
    const occupiedSet = new Set([
      ...BOOKING_INITIAL_OCCUPIED,
      ...customOccupied,
    ]);

    return BOOKING_BASE_HOURS.map((hour) => {
      const occupied = occupiedSet.has(hour);
      return {
        label: hour,
        value: hour,
        disabled: occupied,
        sublabel: occupied ? BOOKING_TEXTS.occupiedSublabel : undefined,
      };
    });
  }

  /** Selecciona una franja horaria validando colisión (CA-10.3) */
  selectSlot(hour: string): {
    accepted: boolean;
    collisionBanner: BookingBannerState | null;
  } {
    const target = this.slots().find((s) => s.value === hour);
    if (
      !target ||
      target.disabled ||
      hour === BOOKING_COLLISION_SIMULATED_HOUR
    ) {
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
    const exists = BOOKING_VENUES.some((v) => v.id === venueId);
    if (exists) {
      this.selectedVenueId.set(venueId);
      const currentSlot = this.selectedSlot();
      const firstAvailable =
        this.slots().find(
          (s) => !s.disabled && s.value !== BOOKING_COLLISION_SIMULATED_HOUR,
        )?.value ?? '';
      const stillFree = this.slots().some(
        (s) => s.value === currentSlot && !s.disabled,
      );
      if (!stillFree) {
        this.selectedSlot.set(firstAvailable);
      }
    }
  }

  /** Actualiza la fecha seleccionada */
  setDate(dateValue: Date | string): void {
    const parsed = ComponentsBookATimeSlotService.parseDate(dateValue);
    if (parsed) {
      this.selectedDate.set(ComponentsBookATimeSlotService.stripTime(parsed));
    }
  }

  /** Confirma la reserva, bloquea la franja para evitar duplicados y retorna CA-10.5 */
  confirmBooking(): BookingConfirmationResult {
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

    const hour = this.selectedSlot();
    const slotObj = this.slots().find((s) => s.value === hour);
    if (!hour || !slotObj) {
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

    if (slotObj.disabled || hour === BOOKING_COLLISION_SIMULATED_HOUR) {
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

    const key = `${this.selectedVenueId()}::${this.selectedDateIso()}`;
    this.occupiedByKey.update((map) => ({
      ...map,
      [key]: [...(map[key] ?? []), hour],
    }));

    return {
      ok: true,
      banner: {
        title: BOOKING_TEXTS.confirmedTitle,
        detail: '',
        accentColor: BOOKING_COLORS.successAccent,
        bgColor: BOOKING_COLORS.successBg,
        icon: 'pi pi-check-circle',
        actionLabel: BOOKING_TEXTS.viewMyReservations,
      },
    };
  }
}
