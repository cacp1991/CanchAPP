import { Injectable } from '@angular/core';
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
 * Lógica de negocio y reglas HU-14 para la gestión de torneos e inscripciones.
 */
@Injectable()
export class ComponentsTournamentsService {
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

  /** Construye el texto meta inferior con ícono, fecha y sede. */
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

  /** Ejecuta la inscripción validando duplicados (CA-14.3) y cierre por cupos (CA-14.4). */
  enroll(list: TournamentItem[], tournamentId: string): EnrollResult {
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
  }
}
