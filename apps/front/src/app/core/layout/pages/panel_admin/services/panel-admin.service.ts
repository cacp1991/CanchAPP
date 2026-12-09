import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiDiscipline,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../../core/auth/session.service';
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
import type { VenueCourtModalSubmitPayload } from '../../../../../shared/components/app-venue-court-modal/interfaz/app-venue-court-modal.interfaz';

/**
 * Servicio de negocio del Panel de Administración del Club (HU-15 y HU-16)
 * conectado a disciplines, venues, courts y tournaments en NestJS + PostgreSQL.
 */
@Injectable()
export class PanelAdminService {
  private readonly api = inject(CanchappApiService);
  private readonly sessionService = inject(SessionService);

  readonly disciplines = signal<ApiDiscipline[]>([]);
  readonly venues = signal<ApiVenue[]>([]);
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

  /** Carga disciplinas, sedes, canchas y torneos reales desde PostgreSQL. */
  async loadCatalog(): Promise<void> {
    const { apiDisciplines, apiVenues, apiCourts, apiTournaments } =
      await firstValueFrom(
        forkJoin({
          apiDisciplines: this.api.getDisciplines(true),
          apiVenues: this.api.getVenues(),
          apiCourts: this.api.getCourts(),
          apiTournaments: this.api.getTournaments(),
        }),
      );

    this.disciplines.set(apiDisciplines);
    this.venues.set(apiVenues);

    const discMap = new Map(apiDisciplines.map((d) => [d.id, d.name]));
    const venueMap = new Map(apiVenues.map((v) => [v.id, v.name]));

    this.courts.set(
      apiCourts.map((c) => ({
        id: c.id,
        name: c.name,
        discipline: discMap.get(c.discipline_id) ?? c.discipline_id,
        venue: venueMap.get(c.venue_id) ?? c.venue_id,
        schedule: `${c.open_time.slice(0, 5)} - ${c.close_time.slice(0, 5)}`,
        hourlyRate: Number(c.hourly_rate_cop),
      })),
    );

    this.tournaments.set(
      apiTournaments.map((t) => ({
        id: t.id,
        name: t.name,
        discipline: discMap.get(t.discipline_id) ?? t.discipline_id,
        eventDate: t.event_date,
        prize: `$ ${Number(t.prize_cop).toLocaleString('es-CO')}`,
        slots: t.max_slots,
      })),
    );
  }

  /** Registra una sede + cancha atómicamente desde un punto del mapa (POST /api/venues/with-court). */
  async registerCourtFromMap(
    payload: VenueCourtModalSubmitPayload,
  ): Promise<AdminActionResult<CourtRecord>> {
    const user = this.sessionService.currentUser();
    if (!user) {
      return this.errorResult(
        'Inicia sesión como administrador para guardar la sede y cancha desde el mapa.',
      );
    }

    const discipline = this.findDiscipline(payload.disciplineId);
    if (!discipline) {
      return this.errorResult(
        'Selecciona una disciplina válida del catálogo antes de guardar.',
      );
    }

    try {
      const response = await firstValueFrom(
        this.api.createVenueWithCourt({
          admin_user_id: user.id,
          venue_name: payload.venueName,
          neighborhood: payload.neighborhood,
          city: payload.city,
          department: payload.department || null,
          territory_type: payload.territoryType,
          address: payload.address,
          latitude: payload.latitude,
          longitude: payload.longitude,
          is_mock_data: payload.isMockData,
          discipline_id: discipline.id,
          court_name: payload.courtName,
          open_time: payload.openTime,
          close_time: payload.closeTime,
          hourly_rate_cop: payload.hourlyRateCop,
        }),
      );

      this.venues.update((list) => {
        const exists = list.some((v) => v.id === response.venue.id);
        return exists ? list : [...list, response.venue];
      });

      const created: CourtRecord = {
        id: response.court.id,
        name: response.court.name,
        discipline: discipline.name,
        venue: response.venue.name,
        schedule: `${response.court.open_time.slice(0, 5)} - ${response.court.close_time.slice(0, 5)}`,
        hourlyRate: Number(response.court.hourly_rate_cop),
      };
      this.courts.update((list) => [...list, created]);

      return {
        ok: true,
        data: created,
        banner: {
          title: PANEL_ADMIN_TEXTS.courtSuccess,
          detail: `${response.venue.name} · ${response.venue.city} (${response.venue.neighborhood})`,
          accentColor: PANEL_ADMIN_COLORS.successAccent,
          bgColor: PANEL_ADMIN_COLORS.successBg,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return this.errorResult(PANEL_ADMIN_TEXTS.courtDuplicateError, true);
      }
      return this.errorResult(this.extractHttpError(error));
    }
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

  /** Registra una cancha real en POST /api/courts (y sede en POST /api/venues si no existe) */
  async registerCourt(
    payload: CreateCourtPayload,
  ): Promise<AdminActionResult<CourtRecord>> {
    const name = payload.name.trim();
    const venueName = payload.venue.trim();
    const schedule = payload.schedule.trim();
    const rate = Number(payload.hourlyRate);

    if (
      !name ||
      !venueName ||
      !schedule ||
      !Number.isFinite(rate) ||
      rate <= 0
    ) {
      return this.errorResult(PANEL_ADMIN_ERROR_MAPS.hourlyRate.positiveNumber);
    }

    const duplicated = this.courts().some(
      (court) =>
        court.name.toLowerCase() === name.toLowerCase() &&
        court.venue.toLowerCase() === venueName.toLowerCase(),
    );
    if (duplicated) {
      return this.errorResult(PANEL_ADMIN_TEXTS.courtDuplicateError, true);
    }

    const discipline = this.findDiscipline(payload.discipline);
    if (!discipline) {
      return this.errorResult(
        'No se encontró la disciplina seleccionada en el catálogo de base de datos.',
      );
    }

    const user = this.sessionService.currentUser();
    let targetVenue = this.venues().find(
      (v) => v.name.toLowerCase() === venueName.toLowerCase(),
    );

    if (!targetVenue) {
      if (!user) {
        return this.errorResult(
          'Inicia sesión como administrador para registrar una nueva sede y cancha.',
        );
      }
      try {
        targetVenue = await firstValueFrom(
          this.api.createVenue({
            admin_user_id: user.id,
            name: venueName,
            neighborhood: 'Bogotá',
            city: 'Bogotá',
            address: venueName,
            latitude: 4.667,
            longitude: -74.054,
          }),
        );
        this.venues.update((list) => [...list, targetVenue as ApiVenue]);
      } catch (error) {
        return this.errorResult(this.extractHttpError(error));
      }
    }

    const { openTime, closeTime } = this.parseSchedule(schedule);
    try {
      const saved = await firstValueFrom(
        this.api.createCourt({
          venue_id: targetVenue.id,
          discipline_id: discipline.id,
          name,
          open_time: openTime,
          close_time: closeTime,
          hourly_rate_cop: rate,
          is_active: true,
        }),
      );

      const created: CourtRecord = {
        id: saved.id,
        name: saved.name,
        discipline: discipline.name,
        venue: targetVenue.name,
        schedule: `${openTime} - ${closeTime}`,
        hourlyRate: Number(saved.hourly_rate_cop),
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
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return this.errorResult(PANEL_ADMIN_TEXTS.courtDuplicateError, true);
      }
      return this.errorResult(this.extractHttpError(error));
    }
  }

  /** Publica un torneo real en POST /api/tournaments (HU-16, CA-16.2) */
  async publishTournament(
    payload: CreateTournamentPayload,
  ): Promise<AdminActionResult<TournamentRecord>> {
    const name = payload.name.trim();
    const prize = payload.prize.trim();
    const slots = Number(payload.slots);
    const parsedDate = PanelAdminService.parseDate(payload.eventDate);
    const today = PanelAdminService.stripTime(new Date());

    if (
      !parsedDate ||
      PanelAdminService.stripTime(parsedDate).getTime() <= today.getTime()
    ) {
      return this.errorResult(PANEL_ADMIN_ERROR_MAPS.eventDate.futureDate);
    }

    if (
      !Number.isInteger(slots) ||
      slots < PANEL_ADMIN_LIMITS.minSlots ||
      slots > PANEL_ADMIN_LIMITS.maxSlots
    ) {
      return this.errorResult(PANEL_ADMIN_ERROR_MAPS.slots.integerRange);
    }

    const user = this.sessionService.currentUser();
    const discipline = this.findDiscipline(payload.discipline);
    const defaultVenue = this.venues()[0];
    if (!user || !discipline || !defaultVenue) {
      return this.errorResult(
        'Asegúrate de estar autenticado y contar con al menos una sede y disciplina en PostgreSQL.',
      );
    }

    const yyyy = parsedDate.getFullYear();
    const mm = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const dd = String(parsedDate.getDate()).padStart(2, '0');
    const eventDateIso = `${yyyy}-${mm}-${dd}`;
    const numericPrize = Number(prize.replace(/[^0-9]/g, '')) || 0;

    try {
      const saved = await firstValueFrom(
        this.api.createTournament({
          created_by_admin_id: user.id,
          venue_id: defaultVenue.id,
          discipline_id: discipline.id,
          name,
          event_date: eventDateIso,
          prize_cop: numericPrize,
          max_slots: slots,
        }),
      );

      const created: TournamentRecord = {
        id: saved.id,
        name: saved.name,
        discipline: discipline.name,
        eventDate: `${dd}/${mm}/${yyyy}`,
        prize: `$ ${numericPrize.toLocaleString('es-CO')}`,
        slots: saved.max_slots,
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
    } catch (error) {
      return this.errorResult(this.extractHttpError(error));
    }
  }

  /** Construye el resumen del catálogo publicado para el modal "Ver catálogo" */
  getCatalogSummary(): string {
    const courtsCount = this.courts().length;
    const tournamentsCount = this.tournaments().length;
    if (courtsCount === 0 && tournamentsCount === 0) {
      return 'Aún no hay canchas ni torneos registrados en la base de datos. Registra una cancha o publica un torneo para verlo listado aquí.';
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

  private findDiscipline(input: string): ApiDiscipline | undefined {
    const q = input.trim().toLowerCase();
    return this.disciplines().find(
      (d) =>
        d.name.toLowerCase() === q ||
        d.slug.toLowerCase() === q ||
        d.id.toLowerCase() === q,
    );
  }

  private parseSchedule(schedule: string): {
    openTime: string;
    closeTime: string;
  } {
    const matches = schedule.match(/\b([01]?\d|2[0-3]):[0-5]\d\b/g);
    if (matches && matches.length >= 2) {
      return {
        openTime: matches[0].padStart(5, '0'),
        closeTime: matches[1].padStart(5, '0'),
      };
    }
    return { openTime: '06:00', closeTime: '23:00' };
  }

  private errorResult<T>(
    title: string,
    isWarning = false,
  ): AdminActionResult<T> {
    return {
      ok: false,
      banner: {
        title,
        detail: '',
        accentColor: PANEL_ADMIN_COLORS.errorAccent,
        bgColor: PANEL_ADMIN_COLORS.errorBg,
        icon: isWarning ? 'pi pi-exclamation-triangle' : 'pi pi-times-circle',
      },
    };
  }

  private extractHttpError(error: unknown): string {
    if (
      error instanceof HttpErrorResponse &&
      typeof error.error?.message === 'string'
    ) {
      return error.error.message;
    }
    return 'No se pudo completar la operación contra el servidor.';
  }
}
