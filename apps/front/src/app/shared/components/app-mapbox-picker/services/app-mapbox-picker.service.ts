import { Injectable } from '@angular/core';
import {
  APP_LEAFLET_TILE_LAYERS,
  APP_MAPBOX_PICKER_DEFAULTS,
  APP_MAPBOX_ZONE_PRESETS,
} from '../consts/app-mapbox-picker.const';
import type {
  GeolocationResolution,
  MapCoordinates,
  MapProjectedMarker,
  MapSearchResult,
  MapVenueMarker,
  MapboxStyleKey,
} from '../interfaz/app-mapbox-picker.interfaz';

/**
 * Servicio reutilizable de proyección de coordenadas, detección de token Mapbox
 * y obtención de geolocalización del navegador con fallback seguro.
 */
@Injectable()
export class AppMapboxPickerService {
  /** Verifica si hay un token público válido de Mapbox (`pk.*`). */
  hasValidMapboxToken(token: string | null | undefined): boolean {
    return typeof token === 'string' && token.trim().startsWith('pk.');
  }

  /** Normaliza latitud y longitud a 6 decimales dentro de rangos geográficos válidos. */
  normalizeCoordinates(coords: MapCoordinates): MapCoordinates {
    const clampedLat = Math.max(-90, Math.min(90, Number(coords.lat)));
    const clampedLng = Math.max(-180, Math.min(180, Number(coords.lng)));
    return {
      lat: Number(clampedLat.toFixed(6)),
      lng: Number(clampedLng.toFixed(6)),
    };
  }

  /** Convierte un clic normalizado [0..1] sobre el lienzo del mapa fallback a coordenadas reales. */
  ratioToCoordinates(
    ratioX: number,
    ratioY: number,
    center: MapCoordinates,
  ): MapCoordinates {
    const rx = Math.max(0, Math.min(1, ratioX));
    const ry = Math.max(0, Math.min(1, ratioY));
    const lat = center.lat + (0.5 - ry) * APP_MAPBOX_PICKER_DEFAULTS.latSpanDeg;
    const lng = center.lng + (rx - 0.5) * APP_MAPBOX_PICKER_DEFAULTS.lngSpanDeg;
    return this.normalizeCoordinates({ lat, lng });
  }

  /** Proyecta coordenadas geográficas a porcentajes [0..100] sobre el lienzo fallback. */
  coordinatesToRatio(
    coords: MapCoordinates,
    center: MapCoordinates,
  ): { leftPct: number; topPct: number } {
    const rx =
      0.5 + (coords.lng - center.lng) / APP_MAPBOX_PICKER_DEFAULTS.lngSpanDeg;
    const ry =
      0.5 - (coords.lat - center.lat) / APP_MAPBOX_PICKER_DEFAULTS.latSpanDeg;
    return {
      leftPct: Number((Math.max(0.04, Math.min(0.96, rx)) * 100).toFixed(2)),
      topPct: Number((Math.max(0.06, Math.min(0.94, ry)) * 100).toFixed(2)),
    };
  }

  /** Proyecta una lista de marcadores sobre el área visible del mapa fallback. */
  projectMarkers(
    markers: MapVenueMarker[],
    center: MapCoordinates,
  ): MapProjectedMarker[] {
    return markers.map((marker) => {
      const pos = this.coordinatesToRatio(
        { lat: marker.lat, lng: marker.lng },
        center,
      );
      return {
        marker,
        leftPct: pos.leftPct,
        topPct: pos.topPct,
      };
    });
  }

  /** Formatea coordenadas para mostrar en la interfaz. */
  formatCoordinates(coords: MapCoordinates | null): string {
    if (!coords) return '--, --';
    return `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;
  }

  /** Resuelve la ubicación actual mediante Geolocation API o devuelve fallback seguro. */
  resolveCurrentPosition(
    fallbackCenter: MapCoordinates = APP_MAPBOX_PICKER_DEFAULTS.center,
    geolocationObj?: Pick<Geolocation, 'getCurrentPosition'> | null,
  ): Promise<GeolocationResolution> {
    const geo =
      geolocationObj !== undefined
        ? geolocationObj
        : typeof navigator !== 'undefined' && navigator.geolocation
          ? navigator.geolocation
          : null;

    if (!geo) {
      return Promise.resolve({
        ok: false,
        coords: this.normalizeCoordinates(fallbackCenter),
        source: 'fallback',
        message:
          'Tu navegador no soporta geolocalización; se usa la zona predeterminada.',
      });
    }

    return new Promise<GeolocationResolution>((resolve) => {
      geo.getCurrentPosition(
        (pos) => {
          resolve({
            ok: true,
            coords: this.normalizeCoordinates({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            }),
            source: 'browser',
            message: 'Ubicación GPS obtenida desde tu dispositivo.',
          });
        },
        () => {
          resolve({
            ok: false,
            coords: this.normalizeCoordinates(fallbackCenter),
            source: 'fallback',
            message:
              'Permiso de ubicación denegado o no disponible; puedes elegir una zona en el mapa.',
          });
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 },
      );
    });
  }

  getPresets() {
    return APP_MAPBOX_ZONE_PRESETS;
  }

  getLeafletTileConfig(styleKey: MapboxStyleKey) {
    return APP_LEAFLET_TILE_LAYERS[styleKey];
  }

  /**
   * Busca coincidencias en sedes/canchas del mapa, zonas locales y Mapbox Geocoding API.
   */
  async searchLocationsAndMarkers(
    query: string,
    markers: MapVenueMarker[],
    token: string,
    fetchFn: typeof fetch = globalThis.fetch,
  ): Promise<MapSearchResult[]> {
    const q = query.trim();
    if (!q) return [];
    const norm = q.toLowerCase();
    const results: MapSearchResult[] = [];

    for (const marker of markers) {
      const haystack =
        `${marker.title} ${marker.subtitle ?? ''} ${marker.territoryLabel ?? ''}`.toLowerCase();
      if (haystack.includes(norm)) {
        results.push({
          id: `venue-${marker.id}`,
          label: marker.title,
          subtitle: marker.subtitle ?? 'Sede registrada en el mapa',
          coords: this.normalizeCoordinates({
            lat: marker.lat,
            lng: marker.lng,
          }),
          kind: 'venue',
          marker,
        });
      }
    }

    if (this.hasValidMapboxToken(token) && typeof fetchFn === 'function') {
      try {
        const url =
          `https://api.mapbox.com/geocoding/v5/mapbox.places/` +
          `${encodeURIComponent(q)}.json?country=co&language=es&limit=5&access_token=${encodeURIComponent(token.trim())}`;
        const res = await fetchFn(url);
        if (res.ok) {
          const data = (await res.json()) as {
            features?: Array<{
              id?: string;
              text?: string;
              place_name?: string;
              center?: [number, number];
            }>;
          };
          for (const f of data.features ?? []) {
            if (!Array.isArray(f.center) || f.center.length < 2) continue;
            results.push({
              id: `place-${f.id ?? f.place_name ?? results.length}`,
              label: f.text ?? f.place_name ?? q,
              subtitle: f.place_name ?? 'Ubicación Mapbox',
              coords: this.normalizeCoordinates({
                lat: f.center[1],
                lng: f.center[0],
              }),
              kind: 'place',
            });
          }
        }
      } catch {
        // Mantiene resultados locales si falla la red
      }
    }

    if (results.length === 0) {
      for (const preset of APP_MAPBOX_ZONE_PRESETS) {
        if (
          preset.label.toLowerCase().includes(norm) ||
          preset.territoryType.toLowerCase().includes(norm)
        ) {
          results.push({
            id: `preset-${preset.id}`,
            label: preset.label,
            subtitle: `Zona ${preset.territoryType}`,
            coords: this.normalizeCoordinates(preset.coords),
            kind: 'place',
          });
        }
      }
    }

    return results.slice(0, 6);
  }
}
