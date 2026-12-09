import { inject, Injectable } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import type {
  ApiBootstrapPointResponse,
  ApiCourt,
  ApiDiscipline,
  ApiNotification,
  ApiVenue,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { EXPLORER_GPS_COORDS } from '../consts/components-explorer.const';
import { VENUE_TERRITORY_TEMPLATES } from '../../../../../shared/components/app-venue-court-modal/consts/app-venue-court-modal.const';
import type {
  ExplorerClubItem,
  ExplorerDisciplineId,
  ExplorerDisciplineItem,
  ExplorerGpsMode,
} from '../interfaz/components-explorer.interfaz';
import type { MapCoordinates } from '../../../../../shared/components/app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';

/**
 * Lógica de carga real desde APIs MER, búsqueda, filtrado y ordenamiento GPS para Explorar.
 */
@Injectable()
export class ComponentsExplorerService {
  private readonly api = inject(CanchappApiService);

  /** Carga disciplinas, sedes ordenadas por GPS Haversine y canchas activas (autosembrando si está vacío). */
  async loadExplorerData(
    gpsMode: ExplorerGpsMode,
    customCoords?: MapCoordinates | null,
  ): Promise<{
    clubs: ExplorerClubItem[];
    disciplines: ExplorerDisciplineItem[];
  }> {
    const coords = customCoords ?? EXPLORER_GPS_COORDS[gpsMode];
    let { apiDisciplines, apiVenues, apiCourts } = await firstValueFrom(
      forkJoin({
        apiDisciplines: this.api.getDisciplines(true),
        apiVenues: this.api.getVenues({ lat: coords.lat, lng: coords.lng }),
        apiCourts: this.api.getCourts({ active: true }),
      }),
    );

    if (
      (apiDisciplines.length === 0 ||
        apiVenues.length === 0 ||
        apiCourts.length === 0) &&
      typeof this.api.bootstrapDemoData === 'function'
    ) {
      try {
        await firstValueFrom(this.api.bootstrapDemoData({ forceMore: false }));
        const reloaded = await firstValueFrom(
          forkJoin({
            apiDisciplines: this.api.getDisciplines(true),
            apiVenues: this.api.getVenues({ lat: coords.lat, lng: coords.lng }),
            apiCourts: this.api.getCourts({ active: true }),
          }),
        );
        apiDisciplines = reloaded.apiDisciplines;
        apiVenues = reloaded.apiVenues;
        apiCourts = reloaded.apiCourts;
      } catch {
        // Continúa con lo disponible si falla el autosembrado
      }
    }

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
        venueId: court.venue_id,
        disciplineId: discipline?.slug ?? court.discipline_id,
        disciplineLabel: discipline?.name ?? 'Deporte',
        distanceKm: distance,
        altDistanceKm: distance,
        name: venue?.name ?? court.name,
        courtLabel: court.name,
        neighborhood: venue?.neighborhood ?? '',
        city: venue?.city ?? '',
        territoryType: venue?.territory_type ?? 'urbano',
        latitude: venue ? Number(venue.latitude) : undefined,
        longitude: venue ? Number(venue.longitude) : undefined,
        priceCop: Number(court.hourly_rate_cop),
      };
    });

    return { clubs, disciplines };
  }

  /** Genera más centros deportivos, partidos, torneos y fechas de reserva aleatorios con Faker. */
  async generateMoreDemoCenters(): Promise<void> {
    if (typeof this.api.bootstrapDemoData !== 'function') return;
    await firstValueFrom(
      this.api.bootstrapDemoData({ forceMore: true, centersCount: 5 }),
    );
  }

  /** Siembra un centro deportivo + partido abierto + torneo + reserva en una coordenada del mapa. */
  async bootstrapPointAndOpenMatches(
    coords: MapCoordinates,
    userId?: string,
  ): Promise<ApiBootstrapPointResponse | null> {
    if (typeof this.api.bootstrapMapPoint !== 'function') return null;
    try {
      return await firstValueFrom(
        this.api.bootstrapMapPoint({
          lat: coords.lat,
          lng: coords.lng,
          user_id: userId,
        }),
      );
    } catch {
      return null;
    }
  }

  /** Guarda la ubicación seleccionada por un usuario autenticado en user_locations. */
  async persistUserLocation(
    userId: string,
    coords: MapCoordinates,
    label = 'Zona de exploración',
    city = 'Ubicación mapa',
    neighborhood: string | null = null,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.api.createUserLocation({
          user_id: userId,
          label,
          territory_type: 'ciudad',
          city,
          neighborhood,
          latitude: coords.lat,
          longitude: coords.lng,
          is_default: true,
        }),
      );
    } catch {
      // No bloquea la exploración si falla la persistencia opcional
    }
  }

  /** Resuelve el nombre de ciudad o municipio para unas coordenadas dadas. */
  async resolvePlaceLabel(
    coords: MapCoordinates,
    clubs: ExplorerClubItem[] = [],
    fetchFn: typeof fetch = globalThis.fetch,
  ): Promise<{ label: string; city: string; neighborhood: string }> {
    if (typeof fetchFn === 'function') {
      try {
        const url =
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2` +
          `&lat=${coords.lat}&lon=${coords.lng}&accept-language=es`;
        const res = await fetchFn(url);
        if (res.ok) {
          const data = (await res.json()) as {
            address?: {
              city?: string;
              town?: string;
              village?: string;
              municipality?: string;
              county?: string;
              suburb?: string;
              neighbourhood?: string;
              hamlet?: string;
            };
          };
          const addr = data.address;
          const city =
            addr?.city ||
            addr?.town ||
            addr?.village ||
            addr?.municipality ||
            addr?.county ||
            '';
          const neighborhood =
            addr?.suburb || addr?.neighbourhood || addr?.hamlet || '';
          if (city) {
            const label =
              neighborhood && neighborhood !== city
                ? `${city} · ${neighborhood}`
                : city;
            return { label, city, neighborhood };
          }
        }
      } catch {
        // Fallback local si Nominatim no responde
      }
    }

    const nearestClub = clubs.find(
      (c) =>
        c.latitude !== undefined &&
        c.longitude !== undefined &&
        Math.hypot(c.latitude - coords.lat, c.longitude - coords.lng) < 0.12 &&
        Boolean(c.city),
    );
    if (nearestClub) {
      const label = nearestClub.neighborhood
        ? `${nearestClub.city} · ${nearestClub.neighborhood}`
        : nearestClub.city;
      return {
        label,
        city: nearestClub.city,
        neighborhood: nearestClub.neighborhood,
      };
    }

    let best = VENUE_TERRITORY_TEMPLATES[0];
    let bestDist = Infinity;
    for (const tpl of VENUE_TERRITORY_TEMPLATES) {
      const d = Math.hypot(tpl.lat - coords.lat, tpl.lng - coords.lng);
      if (d < bestDist) {
        bestDist = d;
        best = tpl;
      }
    }
    const label = best.neighborhood
      ? `${best.city} · ${best.neighborhood}`
      : best.city;
    return { label, city: best.city, neighborhood: best.neighborhood };
  }

  /** Obtiene la ubicación predeterminada guardada del usuario autenticado. */
  async loadDefaultUserLocation(
    userId: string,
  ): Promise<MapCoordinates | null> {
    if (typeof this.api.getUserLocations !== 'function') return null;
    try {
      const list = await firstValueFrom(this.api.getUserLocations(userId));
      const target = list.find((l) => l.is_default) ?? list[0];
      if (!target) return null;
      return {
        lat: Number(target.latitude),
        lng: Number(target.longitude),
      };
    } catch {
      return null;
    }
  }

  /** Resuelve la ubicación GPS real del navegador con fallback seguro. */
  resolveBrowserLocation(
    fallbackCoords: MapCoordinates,
    geolocationObj?: Pick<Geolocation, 'getCurrentPosition'> | null,
  ): Promise<{ ok: boolean; coords: MapCoordinates; message: string }> {
    const geo =
      geolocationObj !== undefined
        ? geolocationObj
        : typeof navigator !== 'undefined' && navigator.geolocation
          ? navigator.geolocation
          : null;

    if (!geo) {
      return Promise.resolve({
        ok: false,
        coords: fallbackCoords,
        message: 'Geolocalización no disponible; usando zona actual.',
      });
    }

    return new Promise((resolve) => {
      geo.getCurrentPosition(
        (pos) => {
          resolve({
            ok: true,
            coords: {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
            },
            message: 'Ubicación GPS actualizada desde tu dispositivo.',
          });
        },
        () => {
          resolve({
            ok: false,
            coords: fallbackCoords,
            message: 'No se obtuvo permiso de GPS; usando zona actual.',
          });
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 },
      );
    });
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
