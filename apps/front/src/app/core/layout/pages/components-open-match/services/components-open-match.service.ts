import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiCourt,
  ApiDiscipline,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../../core/auth/session.service';
import {
  OPEN_MATCH_COLORS,
  OPEN_MATCH_TEXTS,
} from '../consts/components-open-match.const';
import type {
  OpenMatchBannerState,
  OpenMatchCounts,
  OpenMatchFilter,
  OpenMatchItem,
} from '../interfaz/components-open-match.interfaz';

export interface JoinMatchResult {
  updatedList: OpenMatchItem[];
  banner: OpenMatchBannerState;
}

/**
 * Reglas de negocio y consumo real de /api/open-matches y /api/open-match-participants (HU-13).
 */
@Injectable()
export class ComponentsOpenMatchService {
  private readonly api = inject(CanchappApiService);
  private readonly sessionService = inject(SessionService);

  /** Carga partidos abiertos reales desde PostgreSQL sin datos mock. */
  async loadMatches(): Promise<OpenMatchItem[]> {
    const userId = this.sessionService.currentUser()?.id;
    const { apiMatches, apiCourts, apiVenues, apiDisciplines, enrollments } =
      await firstValueFrom(
        forkJoin({
          apiMatches: this.api.getOpenMatches(),
          apiCourts: this.api.getCourts(),
          apiVenues: this.api.getVenues(),
          apiDisciplines: this.api.getDisciplines(),
          enrollments: this.api.getOpenMatchParticipants(undefined, userId),
        }),
      );

    const courtMap = new Map<string, ApiCourt>(apiCourts.map((c) => [c.id, c]));
    const venueMap = new Map<string, ApiVenue>(apiVenues.map((v) => [v.id, v]));
    const disciplineMap = new Map<string, ApiDiscipline>(
      apiDisciplines.map((d) => [d.id, d]),
    );
    const joinedMatchIds = new Set(
      userId ? enrollments.map((e) => e.match_id) : [],
    );

    return apiMatches.map((match) => {
      const court = courtMap.get(match.court_id);
      const venue = court ? venueMap.get(court.venue_id) : undefined;
      const discipline = disciplineMap.get(match.discipline_id);
      const startsAt = new Date(match.starts_at);
      const scheduleLabel = Number.isNaN(startsAt.getTime())
        ? String(match.starts_at)
        : startsAt.toLocaleString('es-CO', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

      return {
        id: match.id,
        discipline: discipline?.slug ?? match.discipline_id,
        sportIcon: discipline?.icon ?? '🏅',
        disciplineLabel: discipline?.name ?? 'Deporte',
        scheduleLabel,
        levelLabel: match.skill_level,
        venue: venue?.name ?? court?.name ?? 'Sede',
        slotsRemaining: match.slots_remaining,
        maxPlayers: match.max_players,
        joined: joinedMatchIds.has(match.id),
        imageUrl: match.image_url ?? discipline?.image_url ?? '',
      };
    });
  }

  /** Devuelve la línea superior verde con horario y nivel. */
  formatEyebrow(item: OpenMatchItem): string {
    return `${item.scheduleLabel} · ${item.levelLabel}`;
  }

  /** Devuelve el título del partido con el ícono de la disciplina. */
  formatTitle(item: OpenMatchItem): string {
    return `${item.sportIcon} ${item.disciplineLabel}`;
  }

  /** Devuelve la línea inferior con sede y cupos disponibles. */
  formatSubtitle(item: OpenMatchItem): string {
    if (item.slotsRemaining <= 0) {
      return `${item.venue} · 0 cupos disponibles`;
    }
    return `${item.venue} · faltan ${item.slotsRemaining}`;
  }

  /** Indica si el usuario puede unirse al partido. */
  canJoin(item: OpenMatchItem): boolean {
    return !item.joined && item.slotsRemaining > 0;
  }

  /** Etiqueta del botón de acción según el estado del partido. */
  getButtonLabel(item: OpenMatchItem): string {
    if (item.joined) {
      return OPEN_MATCH_TEXTS.joinedCta;
    }
    if (item.slotsRemaining <= 0) {
      return OPEN_MATCH_TEXTS.fullCta;
    }
    return OPEN_MATCH_TEXTS.joinCta;
  }

  /** Filtra los partidos por disciplina o por partidos unidos. */
  filterMatches(
    list: OpenMatchItem[],
    filter: OpenMatchFilter,
  ): OpenMatchItem[] {
    if (filter === 'all') {
      return list;
    }
    if (filter === 'joined') {
      return list.filter((item) => item.joined);
    }
    return list.filter((item) => item.discipline === filter);
  }

  /** Calcula métricas resumen para escritorio y tableta. */
  computeCounts(list: OpenMatchItem[]): OpenMatchCounts {
    return {
      total: list.length,
      joined: list.filter((item) => item.joined).length,
      availableSlots: list.reduce(
        (acc, item) => acc + Math.max(0, item.slotsRemaining),
        0,
      ),
    };
  }

  /** Procesa la solicitud real para unirse vía POST /api/open-match-participants. */
  async joinMatch(
    list: OpenMatchItem[],
    matchId: string,
  ): Promise<JoinMatchResult> {
    const target = list.find((item) => item.id === matchId);
    if (!target) {
      return {
        updatedList: list,
        banner: {
          title: OPEN_MATCH_TEXTS.fullMatchTitle,
          detail: OPEN_MATCH_TEXTS.fullMatchDetail,
          icon: 'pi-exclamation-triangle',
          accentColor: OPEN_MATCH_COLORS.warnAccent,
          bgColor: OPEN_MATCH_COLORS.warnBg,
        },
      };
    }

    const user = this.sessionService.currentUser();
    if (!user) {
      return {
        updatedList: list,
        banner: {
          title: OPEN_MATCH_TEXTS.authRequiredTitle,
          detail: OPEN_MATCH_TEXTS.authRequiredDetail,
          icon: 'pi-lock',
          accentColor: OPEN_MATCH_COLORS.warnAccent,
          bgColor: OPEN_MATCH_COLORS.warnBg,
        },
      };
    }

    if (target.joined) {
      return {
        updatedList: list,
        banner: {
          title: OPEN_MATCH_TEXTS.alreadyJoinedTitle,
          detail: `${target.disciplineLabel} (${target.venue}): ${OPEN_MATCH_TEXTS.alreadyJoinedDetail}`,
          icon: 'pi-check-circle',
          accentColor: OPEN_MATCH_COLORS.warnAccent,
          bgColor: OPEN_MATCH_COLORS.warnBg,
        },
      };
    }

    if (target.slotsRemaining <= 0) {
      return {
        updatedList: list,
        banner: {
          title: OPEN_MATCH_TEXTS.fullMatchTitle,
          detail: `${target.disciplineLabel} (${target.venue}): ${OPEN_MATCH_TEXTS.fullMatchDetail}`,
          icon: 'pi-exclamation-triangle',
          accentColor: OPEN_MATCH_COLORS.warnAccent,
          bgColor: OPEN_MATCH_COLORS.warnBg,
        },
      };
    }

    try {
      await firstValueFrom(
        this.api.joinOpenMatch({ match_id: matchId, user_id: user.id }),
      );

      const updatedList = list.map((item) =>
        item.id === matchId
          ? {
              ...item,
              joined: true,
              slotsRemaining: Math.max(0, item.slotsRemaining - 1),
            }
          : item,
      );

      return {
        updatedList,
        banner: {
          title: OPEN_MATCH_TEXTS.joinSuccessTitle,
          detail: `${target.disciplineLabel} · ${target.scheduleLabel} en ${target.venue}.`,
          icon: 'pi-check-circle',
          accentColor: OPEN_MATCH_COLORS.successAccent,
          bgColor: OPEN_MATCH_COLORS.successBg,
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return {
          updatedList: list,
          banner: {
            title: OPEN_MATCH_TEXTS.alreadyJoinedTitle,
            detail: `${target.disciplineLabel} (${target.venue}): ${OPEN_MATCH_TEXTS.alreadyJoinedDetail}`,
            icon: 'pi-check-circle',
            accentColor: OPEN_MATCH_COLORS.warnAccent,
            bgColor: OPEN_MATCH_COLORS.warnBg,
          },
        };
      }
      return {
        updatedList: list,
        banner: {
          title: OPEN_MATCH_TEXTS.fullMatchTitle,
          detail:
            error instanceof HttpErrorResponse &&
            typeof error.error?.message === 'string'
              ? error.error.message
              : OPEN_MATCH_TEXTS.fullMatchDetail,
          icon: 'pi-exclamation-triangle',
          accentColor: OPEN_MATCH_COLORS.warnAccent,
          bgColor: OPEN_MATCH_COLORS.warnBg,
        },
      };
    }
  }
}
