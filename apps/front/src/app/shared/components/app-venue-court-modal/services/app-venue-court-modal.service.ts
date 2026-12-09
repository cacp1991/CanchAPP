import { Injectable } from '@angular/core';
import { VENUE_TERRITORY_TEMPLATES } from '../consts/app-venue-court-modal.const';
import type {
  TerritorySeedTemplate,
  VenueCourtModalDraft,
  VenueModalDisciplineOption,
} from '../interfaz/app-venue-court-modal.interfaz';
import type { MapCoordinates } from '../../app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';

interface MapboxGeocodeFeature {
  place_type?: string[];
  text?: string;
  place_name?: string;
  context?: Array<{ id?: string; text?: string }>;
}

/**
 * Servicio generador de datos falsos territoriales (ciudades, municipios, veredas)
 * a partir de un punto del mapa y opcionalmente enriquecido con Mapbox Reverse Geocoding.
 */
@Injectable()
export class AppVenueCourtModalService {
  /** Genera un borrador de sede y cancha único para cada clic/coordenada del mapa. */
  generateMockDataForPoint(
    point: MapCoordinates,
    disciplines: VenueModalDisciplineOption[],
    sequence = 1,
    rotationOffset = 0,
  ): VenueCourtModalDraft {
    const lat = Number(point.lat.toFixed(6));
    const lng = Number(point.lng.toFixed(6));
    const template = this.pickTemplate(lat, lng, rotationOffset);
    const uniqueTag = this.buildUniqueTag(lat, lng, sequence);
    const discipline =
      disciplines.length > 0
        ? disciplines[(Math.abs(sequence) - 1) % disciplines.length]
        : { id: '', name: 'Deporte' };

    const rateJitter =
      ((Math.abs(Math.round(lat * 1000)) + sequence) % 4) * 5000;

    return {
      venueName: `${template.venuePrefix} #${uniqueTag}`,
      territoryType: template.territoryType,
      department: template.department,
      city: template.city,
      neighborhood: template.neighborhood,
      address: `${template.addressPrefix} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      latitude: lat,
      longitude: lng,
      disciplineId: discipline.id,
      courtName: `${template.courtName} ${((sequence - 1) % 4) + 1}`,
      openTime: template.openTime,
      closeTime: template.closeTime,
      hourlyRateCop: template.hourlyRateCop + rateJitter,
      isMockData: true,
    };
  }

  /**
   * Si existe token Mapbox válido (`pk.*`), intenta Reverse Geocoding para completar
   * ciudad/municipio/barrio/vereda reales y los fusiona con los datos generados.
   */
  async enrichWithMapboxGeocode(
    draft: VenueCourtModalDraft,
    token: string,
    fetchFn: typeof fetch = globalThis.fetch,
  ): Promise<{ draft: VenueCourtModalDraft; geocoded: boolean }> {
    const cleanToken = token.trim();
    if (!cleanToken.startsWith('pk.') || typeof fetchFn !== 'function') {
      return { draft, geocoded: false };
    }

    try {
      const url =
        `https://api.mapbox.com/geocoding/v5/mapbox.places/` +
        `${draft.longitude},${draft.latitude}.json?language=es&limit=1&access_token=${encodeURIComponent(cleanToken)}`;
      const response = await fetchFn(url);
      if (!response.ok) {
        return { draft, geocoded: false };
      }

      const data = (await response.json()) as {
        features?: MapboxGeocodeFeature[];
      };
      const feature = data.features?.[0];
      if (!feature) {
        return { draft, geocoded: false };
      }

      const context = feature.context ?? [];
      const place =
        context.find((c) => c.id?.startsWith('place.'))?.text ??
        (feature.place_type?.includes('place') ? feature.text : undefined);
      const region = context.find((c) => c.id?.startsWith('region.'))?.text;
      const locality =
        context.find((c) => c.id?.startsWith('locality.'))?.text ??
        context.find((c) => c.id?.startsWith('neighborhood.'))?.text ??
        feature.text;

      return {
        geocoded: true,
        draft: {
          ...draft,
          city: place || draft.city,
          department: region || draft.department,
          neighborhood: locality || draft.neighborhood,
          address: feature.place_name || draft.address,
        },
      };
    } catch {
      return { draft, geocoded: false };
    }
  }

  private pickTemplate(
    lat: number,
    lng: number,
    rotationOffset: number,
  ): TerritorySeedTemplate {
    const sorted = [...VENUE_TERRITORY_TEMPLATES].sort((a, b) => {
      const da = Math.hypot(a.lat - lat, a.lng - lng);
      const db = Math.hypot(b.lat - lat, b.lng - lng);
      return da - db;
    });

    const poolSize = Math.min(4, sorted.length);
    const index = Math.abs(rotationOffset) % poolSize;
    return sorted[index];
  }

  private buildUniqueTag(lat: number, lng: number, sequence: number): string {
    const coordHash = Math.abs(Math.round((lat * 10000 + lng * 10000) % 900));
    const code = 100 + ((coordHash + sequence * 37) % 900);
    return `${code}-${sequence}`;
  }
}
