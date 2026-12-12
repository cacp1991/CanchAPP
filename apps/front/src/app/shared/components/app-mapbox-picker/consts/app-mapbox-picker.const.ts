import type {
  MapCoordinates,
  MapZonePreset,
  MapboxStyleKey,
} from '../interfaz/app-mapbox-picker.interfaz';

export const APP_MAPBOX_STYLES: Record<
  MapboxStyleKey,
  { label: string; styleUrl: string }
> = {
  satellite: {
    label: 'Satélite',
    styleUrl: 'mapbox://styles/mapbox/satellite-streets-v12',
  },
  dark: {
    label: 'Oscuro',
    styleUrl: 'mapbox://styles/mapbox/dark-v11',
  },
  streets: {
    label: 'Calles',
    styleUrl: 'mapbox://styles/mapbox/streets-v12',
  },
};

export const APP_LEAFLET_TILE_LAYERS: Record<
  MapboxStyleKey,
  { url: string; labelUrl?: string; attribution: string }
> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    labelUrl:
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  streets: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

export const APP_MAPBOX_PICKER_DEFAULTS = {
  center: { lat: 4.667, lng: -74.054 } as MapCoordinates,
  zoom: 12,
  height: '340px',
  styleKey: 'satellite' as MapboxStyleKey,
  styleUrl: APP_MAPBOX_STYLES.satellite.styleUrl,
  latSpanDeg: 0.24,
  lngSpanDeg: 0.32,
} as const;

export const APP_MAPBOX_PICKER_TEXTS = {
  pickerHint:
    'Haz clic en cualquier punto del mapa para extraer coordenadas y abrir el registro.',
  viewerHint: 'Explora las sedes en el mapa, usa tu GPS o selecciona una zona.',
  locateMeCta: 'Mi ubicación',
  locatingLabel: 'Localizando...',
  mapboxLiveBadge: 'Mapbox GL activo',
  leafletLiveBadge: 'Leaflet activo',
  fallbackBadge: 'Mapa interactivo local',
  presetsLabel: 'Saltar a zona:',
  selectedPrefix: 'Punto seleccionado:',
  searchPlaceholder: 'Buscar ciudad, vereda, municipio o cancha...',
  searchCta: 'Buscar',
  searchingLabel: 'Buscando...',
} as const;

export const APP_MAPBOX_ZONE_PRESETS: MapZonePreset[] = [
  {
    id: 'bogota-centro',
    label: 'Bogotá · Zona T',
    territoryType: 'ciudad',
    coords: { lat: 4.667, lng: -74.054 },
  },
  {
    id: 'chia-vereda',
    label: 'Chía · Vereda La Balsa',
    territoryType: 'vereda',
    coords: { lat: 4.854, lng: -74.063 },
  },
  {
    id: 'medellin-poblado',
    label: 'Medellín · El Poblado',
    territoryType: 'ciudad',
    coords: { lat: 6.209, lng: -75.568 },
  },
  {
    id: 'barbosa-vereda',
    label: 'Barbosa · Vereda El Hatillo',
    territoryType: 'vereda',
    coords: { lat: 6.438, lng: -75.331 },
  },
  {
    id: 'rionegro-municipio',
    label: 'Rionegro · Municipio',
    territoryType: 'municipio',
    coords: { lat: 6.155, lng: -75.374 },
  },
  {
    id: 'tunja-centro',
    label: 'Tunja · Centro',
    territoryType: 'ciudad',
    coords: { lat: 5.535, lng: -73.368 },
  },
  {
    id: 'cali-sur',
    label: 'Cali · Ciudad Jardín',
    territoryType: 'ciudad',
    coords: { lat: 3.362, lng: -76.533 },
  },
];
