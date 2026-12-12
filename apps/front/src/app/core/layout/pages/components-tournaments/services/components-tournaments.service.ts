import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiDiscipline,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../../core/auth/session.service';
import {
  TOURNAMENTS_COLORS,
  TOURNAMENTS_TEXTS,
} from '../consts/components-tournaments.const';
import type {
  TournamentBannerState,
  TournamentCounts,
  TournamentFilter,
  TournamentItem,
} from '../interfaz/components-tournaments.interfaz';
import type { MapCoordinates } from '../../../../../shared/components/app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';

export interface EnrollResult {
  updatedList: TournamentItem[];
  banner: TournamentBannerState;
}

/**
 * Lógica de negocio HU-14 conectada a /api/tournaments y /api/tournament-enrollments.
 */
@Injectable()
export class ComponentsTournamentsService {
  private readonly api = inject(CanchappApiService);
  private readonly sessionService = inject(SessionService);

  /** Carga torneos reales desde PostgreSQL (autosembrando si está vacío). */
  async loadTournaments(): Promise<TournamentItem[]> {
    const userId = this.sessionService.currentUser()?.id;
    let { apiTournaments, apiVenues, apiDisciplines, enrollments } =
      await firstValueFrom(
        forkJoin({
          apiTournaments: this.api.getTournaments(),
          apiVenues: this.api.getVenues(),
          apiDisciplines: this.api.getDisciplines(),
          enrollments: this.api.getTournamentEnrollments(undefined, userId),
        }),
      );

    if (
      apiTournaments.length === 0 &&
      typeof this.api.bootstrapDemoData === 'function'
    ) {
      try {
        await firstValueFrom(this.api.bootstrapDemoData({ forceMore: false }));
        const reloaded = await firstValueFrom(
          forkJoin({
            apiTournaments: this.api.getTournaments(),
            apiVenues: this.api.getVenues(),
            apiDisciplines: this.api.getDisciplines(),
            enrollments: this.api.getTournamentEnrollments(undefined, userId),
          }),
        );
        apiTournaments = reloaded.apiTournaments;
        apiVenues = reloaded.apiVenues;
        apiDisciplines = reloaded.apiDisciplines;
        enrollments = reloaded.enrollments;
      } catch {
        // Mantiene lista vacía si falla el autosembrado
      }
    }

    const venueMap = new Map<string, ApiVenue>(apiVenues.map((v) => [v.id, v]));
    const disciplineMap = new Map<string, ApiDiscipline>(
      apiDisciplines.map((d) => [d.id, d]),
    );
    const enrolledIds = new Set(
      userId ? enrollments.map((e) => e.tournament_id) : [],
    );

    return apiTournaments.map((t) => {
      const venue = venueMap.get(t.venue_id);
      const discipline = disciplineMap.get(t.discipline_id);
      const dateObj = new Date(`${t.event_date}T00:00:00`);
      const dateLabel = Number.isNaN(dateObj.getTime())
        ? t.event_date
        : dateObj.toLocaleDateString('es-CO', {
            day: 'numeric',
            month: 'short',
          });

      return {
        id: t.id,
        venueId: venue?.id,
        title: t.name,
        discipline: discipline?.slug ?? t.discipline_id,
        sportIcon: discipline?.icon ?? '🏆',
        prizeAmount: Number(t.prize_cop),
        dateLabel,
        venue: venue?.name ?? 'Sede',
        city: venue?.city,
        neighborhood: venue?.neighborhood,
        latitude: venue ? Number(venue.latitude) : undefined,
        longitude: venue ? Number(venue.longitude) : undefined,
        slotsRemaining: t.slots_remaining,
        maxSlots: t.max_slots,
        enrolled: enrolledIds.has(t.id),
        imageUrl: t.image_url ?? discipline?.image_url ?? '',
      };
    });
  }

  /** Crea un torneo aleatorio en un centro deportivo generado desde el mapa. */
  async bootstrapPointIntoTournaments(
    coords: MapCoordinates,
    currentList: TournamentItem[],
  ): Promise<{
    updatedList: TournamentItem[];
    createdItem: TournamentItem | null;
    banner: TournamentBannerState;
  }> {
    if (typeof this.api.bootstrapMapPoint !== 'function') {
      return {
        updatedList: currentList,
        createdItem: null,
        banner: {
          title: TOURNAMENTS_TEXTS.closedTitle,
          detail: 'Simulador de puntos no disponible.',
          icon: 'pi-exclamation-triangle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }

    try {
      const userId = this.sessionService.currentUser()?.id;
      const created = await firstValueFrom(
        this.api.bootstrapMapPoint({
          lat: coords.lat,
          lng: coords.lng,
          user_id: userId,
        }),
      );
      const t = created.tournament;
      const dateObj = new Date(`${t.event_date}T00:00:00`);
      const dateLabel = Number.isNaN(dateObj.getTime())
        ? t.event_date
        : dateObj.toLocaleDateString('es-CO', {
            day: 'numeric',
            month: 'short',
          });

      const createdItem: TournamentItem = {
        id: t.id,
        venueId: created.venue.id,
        title: t.name,
        discipline: created.discipline.slug,
        sportIcon: created.discipline.icon,
        prizeAmount: Number(t.prize_cop),
        dateLabel,
        venue: created.venue.name,
        city: created.venue.city,
        neighborhood: created.venue.neighborhood,
        latitude: Number(created.venue.latitude),
        longitude: Number(created.venue.longitude),
        slotsRemaining: t.slots_remaining,
        maxSlots: t.max_slots,
        enrolled: false,
        imageUrl: t.image_url ?? created.discipline.image_url ?? '',
      };

      return {
        updatedList: [createdItem, ...currentList],
        createdItem,
        banner: {
          title: `Torneo generado: ${t.name}`,
          detail: `${created.venue.name} · ${created.venue.city} (${created.venue.neighborhood}).`,
          icon: 'pi-trophy',
          accentColor: TOURNAMENTS_COLORS.successAccent,
          bgColor: TOURNAMENTS_COLORS.successBg,
        },
      };
    } catch {
      return {
        updatedList: currentList,
        createdItem: null,
        banner: {
          title: 'No se pudo generar el torneo desde el mapa',
          detail: 'Verifica la conexión con el servidor.',
          icon: 'pi-exclamation-triangle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }
  }

  /** Simula un lote compacto de torneos aleatorios con Faker y límite de tasa en el backend. */
  async generateMoreTournaments(): Promise<{
    tournaments: TournamentItem[];
    banner: TournamentBannerState;
  }> {
    try {
      if (typeof this.api.bootstrapDemoData === 'function') {
        await firstValueFrom(
          this.api.bootstrapDemoData({ forceMore: true, centersCount: 3 }),
        );
      }
      const tournaments = await this.loadTournaments();
      return {
        tournaments,
        banner: {
          title: 'Nuevos torneos simulados',
          detail:
            'Se generaron torneos, sedes y fechas de reserva aleatorias.',
          icon: 'pi-sparkles',
          accentColor: TOURNAMENTS_COLORS.successAccent,
          bgColor: TOURNAMENTS_COLORS.successBg,
        },
      };
    } catch (error) {
      const tournaments = await this.loadTournaments();
      const detail =
        error instanceof HttpErrorResponse && error.status === 429
          ? ((error.error as { message?: string } | undefined)?.message ??
            'Espera unos segundos antes de simular más torneos.')
          : 'No fue posible generar nuevos torneos en este momento.';
      return {
        tournaments,
        banner: {
          title:
            error instanceof HttpErrorResponse && error.status === 429
              ? 'Límite de simulación alcanzado'
              : 'Error al simular torneos',
          detail,
          icon: 'pi-clock',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }
  }

  /** Formatea valores monetarios en COP con separador de miles por punto. */
  formatPrize(amount: number): string {
    return `${TOURNAMENTS_TEXTS.prizePrefix}$${amount.toLocaleString('es-CO')}`;
  }

  /** Retorna la etiqueta del badge de cupos disponibles o estado cerrado. */
  formatSlotsBadge(slots: number): string {
    if (slots <= 0) {
      return 'Sin cupos';
    }
    return slots === 1 ? '1 cupo' : `${slots} cupos`;
  }

  /** Construye el texto meta inferior con fecha y sede. */
  formatMeta(item: TournamentItem): string {
    return `${item.dateLabel} · ${item.venue}`;
  }

  /** Indica si el torneo permite nueva inscripción (no inscrito y con cupos > 0). */
  canEnroll(item: TournamentItem): boolean {
    return !item.enrolled && item.slotsRemaining > 0;
  }

  /** Devuelve el texto del botón según estado del torneo (CA-14.3 / CA-14.4). */
  getButtonLabel(item: TournamentItem): string {
    if (item.enrolled) {
      return TOURNAMENTS_TEXTS.enrolledCta;
    }
    if (item.slotsRemaining <= 0) {
      return TOURNAMENTS_TEXTS.closedCta;
    }
    return TOURNAMENTS_TEXTS.enrollCta;
  }

  /** Filtra la lista por disciplina o estado de inscripción. */
  filterTournaments(
    list: TournamentItem[],
    filter: TournamentFilter,
  ): TournamentItem[] {
    if (filter === 'all') {
      return list;
    }
    if (filter === 'enrolled') {
      return list.filter((item) => item.enrolled);
    }
    return list.filter((item) => item.discipline === filter);
  }

  /** Resume los KPIs visibles en escritorio/tableta. */
  computeCounts(list: TournamentItem[]): TournamentCounts {
    return {
      total: list.length,
      enrolled: list.filter((item) => item.enrolled).length,
      availableSlots: list.reduce(
        (acc, item) => acc + Math.max(0, item.slotsRemaining),
        0,
      ),
    };
  }

  /** Ejecuta la inscripción real contra POST /api/tournament-enrollments (CA-14.3, CA-14.4). */
  async enroll(
    list: TournamentItem[],
    tournamentId: string,
  ): Promise<EnrollResult> {
    const target = list.find((item) => item.id === tournamentId);
    if (!target) {
      return {
        updatedList: list,
        banner: {
          title: TOURNAMENTS_TEXTS.closedTitle,
          detail: TOURNAMENTS_TEXTS.closedDetail,
          icon: 'pi-exclamation-triangle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }

    const user = this.sessionService.currentUser();
    if (!user) {
      return {
        updatedList: list,
        banner: {
          title: TOURNAMENTS_TEXTS.authRequiredTitle,
          detail: TOURNAMENTS_TEXTS.authRequiredDetail,
          icon: 'pi-lock',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }

    if (target.enrolled) {
      return {
        updatedList: list,
        banner: {
          title: TOURNAMENTS_TEXTS.alreadyEnrolledTitle,
          detail: `${target.title}: ${TOURNAMENTS_TEXTS.alreadyEnrolledDetail}`,
          icon: 'pi-check-circle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }

    if (target.slotsRemaining <= 0) {
      return {
        updatedList: list,
        banner: {
          title: TOURNAMENTS_TEXTS.closedTitle,
          detail: `${target.title}: ${TOURNAMENTS_TEXTS.closedDetail}`,
          icon: 'pi-exclamation-triangle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }

    try {
      await firstValueFrom(
        this.api.enrollInTournament({
          tournament_id: tournamentId,
          user_id: user.id,
        }),
      );

      const updatedList = list.map((item) =>
        item.id === tournamentId
          ? {
              ...item,
              enrolled: true,
              slotsRemaining: Math.max(0, item.slotsRemaining - 1),
            }
          : item,
      );

      return {
        updatedList,
        banner: {
          title: TOURNAMENTS_TEXTS.enrollSuccessTitle,
          detail: `Cupo asegurado en ${target.title} (${target.dateLabel} · ${target.venue}).`,
          icon: 'pi-check-circle',
          accentColor: TOURNAMENTS_COLORS.successAccent,
          bgColor: TOURNAMENTS_COLORS.successBg,
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return {
          updatedList: list,
          banner: {
            title: TOURNAMENTS_TEXTS.alreadyEnrolledTitle,
            detail: `${target.title}: ${TOURNAMENTS_TEXTS.alreadyEnrolledDetail}`,
            icon: 'pi-check-circle',
            accentColor: TOURNAMENTS_COLORS.warnAccent,
            bgColor: TOURNAMENTS_COLORS.warnBg,
          },
        };
      }
      return {
        updatedList: list,
        banner: {
          title: TOURNAMENTS_TEXTS.closedTitle,
          detail:
            error instanceof HttpErrorResponse &&
            typeof error.error?.message === 'string'
              ? error.error.message
              : TOURNAMENTS_TEXTS.closedDetail,
          icon: 'pi-exclamation-triangle',
          accentColor: TOURNAMENTS_COLORS.warnAccent,
          bgColor: TOURNAMENTS_COLORS.warnBg,
        },
      };
    }
  }
}
