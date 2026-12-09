import type { ApiTerritoryType } from '../../../../core/api/interfaz/api.interfaz';
import type { MapCoordinates } from '../../app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';

export interface VenueModalDisciplineOption {
  id: string;
  name: string;
}

export interface TerritorySeedTemplate {
  id: string;
  territoryType: ApiTerritoryType;
  city: string;
  department: string;
  neighborhood: string;
  addressPrefix: string;
  venuePrefix: string;
  courtName: string;
  hourlyRateCop: number;
  openTime: string;
  closeTime: string;
  lat: number;
  lng: number;
}

export interface VenueCourtModalDraft {
  venueName: string;
  territoryType: ApiTerritoryType;
  department: string;
  city: string;
  neighborhood: string;
  address: string;
  latitude: number;
  longitude: number;
  disciplineId: string;
  courtName: string;
  openTime: string;
  closeTime: string;
  hourlyRateCop: number;
  isMockData: boolean;
}

export interface VenueCourtModalSubmitPayload extends VenueCourtModalDraft {
  point: MapCoordinates;
}
