import { Injectable } from '@angular/core';
import type {
  ExplorerClubItem,
  ExplorerDisciplineId,
  ExplorerGpsMode,
} from '../interfaz/components-explorer.interfaz';

/**
 * Lógica de búsqueda, filtrado por disciplina y ordenamiento GPS para Explorar.
 */
@Injectable()
export class ComponentsExplorerService {
  /** Obtiene la distancia activa del club según el modo GPS seleccionado. */
  getDistance(club: ExplorerClubItem, gpsMode: ExplorerGpsMode): number {
    return gpsMode === 'gps' ? club.distanceKm : club.altDistanceKm;
  }

  /** Formatea la distancia en kilómetros con un decimal. */
  formatDistance(km: number): string {
    return `${km.toFixed(1)} km`;
  }

  /** Formatea la tarifa horaria en COP con separador de miles. */
  formatPricePerHour(priceCop: number): string {
    return `$ ${priceCop.toLocaleString('es-CO')}/h`;
  }

  /** Construye el texto secundario de cancha y barrio. */
  formatClubMeta(club: ExplorerClubItem): string {
    return `${club.courtLabel} · ${club.neighborhood} ·`;
  }

  /** Filtra por disciplina y texto, y ordena de menor a mayor distancia. */
  filterAndSortClubs(
    clubs: ExplorerClubItem[],
    query: string,
    disciplineId: ExplorerDisciplineId | null,
    gpsMode: ExplorerGpsMode,
  ): ExplorerClubItem[] {
    const normalized = query.trim().toLowerCase();

    return clubs
      .filter((club) => {
        if (disciplineId && club.disciplineId !== disciplineId) {
          return false;
        }
        if (!normalized) {
          return true;
        }
        const haystack = [
          club.name,
          club.courtLabel,
          club.neighborhood,
          club.city,
          club.disciplineLabel,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalized);
      })
      .sort(
        (a, b) => this.getDistance(a, gpsMode) - this.getDistance(b, gpsMode),
      );
  }
}
