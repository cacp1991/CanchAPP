export type MapboxPickerMode = 'picker' | 'viewer';

export type MapEngineType = 'mapbox' | 'leaflet';

export type MapboxStyleKey = 'satellite' | 'dark' | 'streets';

export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface MapSearchResult {
  id: string;
  label: string;
  subtitle: string;
  coords: MapCoordinates;
  kind: 'venue' | 'place';
  marker?: MapVenueMarker;
}

export interface MapVenueMarker {
  id: string;
  courtId?: string;
  title: string;
  subtitle?: string;
  territoryLabel?: string;
  lat: number;
  lng: number;
  priceCop?: number | null;
}

export interface MapZonePreset {
  id: string;
  label: string;
  territoryType: string;
  coords: MapCoordinates;
}

export interface MapProjectedMarker {
  marker: MapVenueMarker;
  leftPct: number;
  topPct: number;
}

export interface GeolocationResolution {
  ok: boolean;
  coords: MapCoordinates;
  source: 'browser' | 'fallback';
  message: string;
}
