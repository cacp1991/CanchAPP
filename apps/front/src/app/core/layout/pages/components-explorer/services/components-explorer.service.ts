import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiCourt,
  ApiDiscipline,
  ApiNotification,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { EXPLORER_GPS_COORDS } from '../consts/components-explorer.const';
import type {
  ExplorerClubItem,
  ExplorerDisciplineId,
  ExplorerDisciplineItem,
  ExplorerGpsMode,
} from '../interfaz/components-explorer.interfaz';

/**
 * Lógica de carga real desde APIs MER, búsqueda, filtrado y ordenamiento GPS para Explorar.
 */
@Injectable()
export class ComponentsExplorerService {
  private readonly api = inject(CanchappApiService);

  /** Carga disciplinas, sedes ordenadas por GPS Haversine y canchas activas desde PostgreSQL. */
  async loadExplorerData(gpsMode: ExplorerGpsMode): Promise<{
    clubs: ExplorerClubItem[];
    disciplines: ExplorerDisciplineItem[];
  }> {
    const coords = EXPLORER_GPS_COORDS[gpsMode];
    const { apiDisciplines, apiVenues, apiCourts } = await firstValueFrom(
      forkJoin({
        apiDisciplines: this.api.getDisciplines(true),
        apiVenues: this.api.getVenues({ lat: coords.lat, lng: coords.lng }),
        apiCourts: this.api.getCourts({ active: true }),
      }),
    );

    const disciplineById = new Map<string, ApiDiscipline>(
      apiDisciplines.map((d) => [d.id, d]),
    );
    const venueById = new Map<string, ApiVenue>(
      apiVenues.map((v) => [v.id, v]),
    );

    const disciplines: ExplorerDisciplineItem[] = apiDisciplines.map((d) => ({
      id: d.slug,
      label: d.name,
      icon: d.icon,
      imageUrl: d.image_url,
    }));

    const clubs: ExplorerClubItem[] = apiCourts.map((court: ApiCourt) => {
      const venue = venueById.get(court.venue_id);
      const discipline = disciplineById.get(court.discipline_id);
      const distance = Number(venue?.distance_km ?? 0);
      return {
        id: court.id,
        courtId: court.id,
        disciplineId: discipline?.slug ?? court.discipline_id,
        disciplineLabel: discipline?.name ?? 'Deporte',
        distanceKm: distance,
        altDistanceKm: distance,
        name: venue?.name ?? court.name,
        courtLabel: court.name,
        neighborhood: venue?.neighborhood ?? '',
        city: venue?.city ?? '',
        priceCop: Number(court.hourly_rate_cop),
      };
    });

    return { clubs, disciplines };
  }

  /** Consulta notificaciones sin leer reales del usuario autenticado. */
  async loadUnreadNotifications(userId: string): Promise<ApiNotification[]> {
    return firstValueFrom(this.api.getNotifications(userId, true));
  }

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
