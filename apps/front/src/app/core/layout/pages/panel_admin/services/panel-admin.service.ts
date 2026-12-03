import { Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import {
  PANEL_ADMIN_COLORS,
  PANEL_ADMIN_ERROR_MAPS,
  PANEL_ADMIN_LIMITS,
  PANEL_ADMIN_TEXTS,
} from '../consts/panel-admin.const';
import type {
  AdminActionResult,
  CourtRecord,
  CreateCourtPayload,
  CreateTournamentPayload,
  TournamentRecord,
} from '../interfaz/panel-admin.interfaz';

/**
 * Servicio de negocio del Panel de Administración del Club (HU-15 y HU-16).
 * Centraliza validadores de tarifa, fecha futura y cupos, prevención de
 * duplicados por sede y persistencia en memoria de canchas y torneos.
 */
@Injectable()
export class PanelAdminService {
  readonly courts = signal<CourtRecord[]>([]);
  readonly tournaments = signal<TournamentRecord[]>([]);

  /** Validador que exige un número finito estrictamente mayor a 0 (CA-15.2) */
  static positiveNumberValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const raw = control.value;
      if (raw === null || raw === undefined || raw === '') return null;
      const numeric = Number(raw);
      return Number.isFinite(numeric) && numeric > 0
        ? null
        : { positiveNumber: true };
    };
  }

  /** Validador que exige una fecha posterior al día actual (CA-16.2) */
  static futureDateValidator(referenceDate?: Date): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const parsed = PanelAdminService.parseDate(control.value);
      if (!parsed) return null;

      const today = PanelAdminService.stripTime(referenceDate ?? new Date());
      const candidate = PanelAdminService.stripTime(parsed);
      return candidate.getTime() > today.getTime()
        ? null
        : { futureDate: true };
    };
  }

  /** Validador que exige un entero dentro del rango [min, max] (CA-16.2) */
  static integerRangeValidator(min: number, max: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const raw = control.value;
      if (raw === null || raw === undefined || raw === '') return null;
      const numeric = Number(raw);
      const valid =
        Number.isInteger(numeric) && numeric >= min && numeric <= max;
      return valid ? null : { integerRange: true };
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
      const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
      if (ddmmyyyy) {
        const day = Number(ddmmyyyy[1]);
        const month = Number(ddmmyyyy[2]) - 1;
        const year = Number(ddmmyyyy[3]);
        const d = new Date(year, month, day);
        return Number.isNaN(d.getTime()) ? null : d;
      }
      const iso = new Date(`${trimmed}T00:00:00`);
      return Number.isNaN(iso.getTime()) ? null : iso;
    }
    return null;
  }

  private static stripTime(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /** Retorna el día siguiente en formato YYYY-MM-DD para bloquear fechas no futuras */
  getTomorrowIso(referenceDate?: Date): string {
    const base = PanelAdminService.stripTime(referenceDate ?? new Date());
    base.setDate(base.getDate() + 1);
    const yyyy = base.getFullYear();
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  /** Registra una nueva cancha verificando unicidad por nombre y sede (HU-15, CA-15.3) */
  registerCourt(payload: CreateCourtPayload): AdminActionResult<CourtRecord> {
    const name = payload.name.trim();
    const venue = payload.venue.trim();
    const schedule = payload.schedule.trim();
    const rate = Number(payload.hourlyRate);

    if (!name || !venue || !schedule || !Number.isFinite(rate) || rate <= 0) {
      return {
        ok: false,
        banner: {
          title: PANEL_ADMIN_ERROR_MAPS.hourlyRate.positiveNumber,
          detail: '',
          accentColor: PANEL_ADMIN_COLORS.errorAccent,
          bgColor: PANEL_ADMIN_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }

    const duplicated = this.courts().some(
      (court) =>
        court.name.toLowerCase() === name.toLowerCase() &&
        court.venue.toLowerCase() === venue.toLowerCase(),
    );

    if (duplicated) {
      return {
        ok: false,
        banner: {
          title: PANEL_ADMIN_TEXTS.courtDuplicateError,
          detail: '',
          accentColor: PANEL_ADMIN_COLORS.errorAccent,
          bgColor: PANEL_ADMIN_COLORS.errorBg,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    const created: CourtRecord = {
      id: `court-${this.courts().length + 1}`,
      name,
      discipline: payload.discipline,
      venue,
      schedule,
      hourlyRate: rate,
    };
    this.courts.update((list) => [...list, created]);

    return {
      ok: true,
      data: created,
      banner: {
        title: PANEL_ADMIN_TEXTS.courtSuccess,
        detail: '',
        accentColor: PANEL_ADMIN_COLORS.successAccent,
        bgColor: PANEL_ADMIN_COLORS.successBg,
        icon: 'pi pi-check-circle',
      },
    };
  }

  /** Publica un torneo validando fecha futura y cupos enteros entre 2 y 64 (HU-16, CA-16.2) */
  publishTournament(
    payload: CreateTournamentPayload,
  ): AdminActionResult<TournamentRecord> {
    const name = payload.name.trim();
    const prize = payload.prize.trim();
    const slots = Number(payload.slots);
    const parsedDate = PanelAdminService.parseDate(payload.eventDate);
    const today = PanelAdminService.stripTime(new Date());

    if (
      !parsedDate ||
      PanelAdminService.stripTime(parsedDate).getTime() <= today.getTime()
    ) {
      return {
        ok: false,
        banner: {
          title: PANEL_ADMIN_ERROR_MAPS.eventDate.futureDate,
          detail: '',
          accentColor: PANEL_ADMIN_COLORS.errorAccent,
          bgColor: PANEL_ADMIN_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }

    if (
      !Number.isInteger(slots) ||
      slots < PANEL_ADMIN_LIMITS.minSlots ||
      slots > PANEL_ADMIN_LIMITS.maxSlots
    ) {
      return {
        ok: false,
        banner: {
          title: PANEL_ADMIN_ERROR_MAPS.slots.integerRange,
          detail: '',
          accentColor: PANEL_ADMIN_COLORS.errorAccent,
          bgColor: PANEL_ADMIN_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }

    const formattedDate = `${String(parsedDate.getDate()).padStart(2, '0')}/${String(
      parsedDate.getMonth() + 1,
    ).padStart(2, '0')}/${parsedDate.getFullYear()}`;

    const created: TournamentRecord = {
      id: `tournament-${this.tournaments().length + 1}`,
      name,
      discipline: payload.discipline,
      eventDate: formattedDate,
      prize,
      slots,
    };
    this.tournaments.update((list) => [...list, created]);

    return {
      ok: true,
      data: created,
      banner: {
        title: PANEL_ADMIN_TEXTS.tournamentSuccess,
        detail: '',
        accentColor: PANEL_ADMIN_COLORS.successAccent,
        bgColor: PANEL_ADMIN_COLORS.successBg,
        icon: 'pi pi-check-circle',
      },
    };
  }

  /** Construye el resumen del catálogo publicado para el modal "Ver catálogo" */
  getCatalogSummary(): string {
    const courtsCount = this.courts().length;
    const tournamentsCount = this.tournaments().length;
    if (courtsCount === 0 && tournamentsCount === 0) {
      return 'Aún no has publicado canchas ni torneos en esta sesión. Registra una cancha o publica un torneo para verlo listado aquí.';
    }

    const courtNames = this.courts()
      .map((c) => `${c.name} (${c.discipline} · ${c.venue})`)
      .join(', ');
    const tournamentNames = this.tournaments()
      .map((t) => `${t.name} (${t.discipline} · ${t.slots} cupos)`)
      .join(', ');

    const parts: string[] = [];
    if (courtsCount > 0) {
      parts.push(`Canchas (${courtsCount}): ${courtNames}.`);
    }
    if (tournamentsCount > 0) {
      parts.push(`Torneos (${tournamentsCount}): ${tournamentNames}.`);
    }
    return parts.join(' ');
  }
}
