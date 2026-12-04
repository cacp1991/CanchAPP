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

  /** Carga torneos reales desde PostgreSQL sin datos mock. */
  async loadTournaments(): Promise<TournamentItem[]> {
    const userId = this.sessionService.currentUser()?.id;
    const { apiTournaments, apiVenues, apiDisciplines, enrollments } =
      await firstValueFrom(
        forkJoin({
          apiTournaments: this.api.getTournaments(),
          apiVenues: this.api.getVenues(),
          apiDisciplines: this.api.getDisciplines(),
          enrollments: this.api.getTournamentEnrollments(undefined, userId),
        }),
      );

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
        title: t.name,
        discipline: discipline?.slug ?? t.discipline_id,
        sportIcon: discipline?.icon ?? '🏆',
        prizeAmount: Number(t.prize_cop),
        dateLabel,
        venue: venue?.name ?? 'Sede',
        slotsRemaining: t.slots_remaining,
        maxSlots: t.max_slots,
        enrolled: enrolledIds.has(t.id),
        imageUrl: t.image_url ?? discipline?.image_url ?? '',
      };
    });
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
