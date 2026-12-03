import { Injectable } from '@angular/core';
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
 * Reglas de negocio y formateo para Partidos abiertos (HU-13).
 */
@Injectable()
export class ComponentsOpenMatchService {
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

  /** Procesa la solicitud para unirse a un partido abierto. */
  joinMatch(list: OpenMatchItem[], matchId: string): JoinMatchResult {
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
  }
}
