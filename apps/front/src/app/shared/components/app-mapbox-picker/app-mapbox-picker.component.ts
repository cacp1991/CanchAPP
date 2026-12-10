import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type {
  DivIcon,
  LeafletMap as LeafletMapType,
  Marker as LeafletMarkerType,
  TileLayer as LeafletTileLayerType,
} from 'leaflet';
import type { Map as MapboxMap, Marker as MapboxMarker } from 'mapbox-gl';
import { MAPBOX_ACCESS_TOKEN } from '../../../core/api/consts/api.const';
import {
  APP_MAPBOX_PICKER_DEFAULTS,
  APP_MAPBOX_PICKER_TEXTS,
  APP_MAPBOX_STYLES,
} from './consts/app-mapbox-picker.const';
import type {
  MapCoordinates,
  MapEngineType,
  MapSearchResult,
  MapVenueMarker,
  MapZonePreset,
  MapboxPickerMode,
  MapboxStyleKey,
} from './interfaz/app-mapbox-picker.interfaz';
import { AppMapboxPickerService } from './services/app-mapbox-picker.service';

@Component({
  selector: 'app-mapbox-picker',
  standalone: true,
  imports: [],
  templateUrl: './app-mapbox-picker.component.html',
  styleUrl: './app-mapbox-picker.component.css',
  providers: [AppMapboxPickerService],
})
export class AppMapboxPicker implements OnDestroy {
  private readonly pickerService = inject(AppMapboxPickerService);
  private readonly injectedToken = inject(MAPBOX_ACCESS_TOKEN, {
    optional: true,
  });

  protected readonly texts = APP_MAPBOX_PICKER_TEXTS;
  protected readonly presets = this.pickerService.getPresets();
  protected readonly engineOptions: Array<{
    key: MapEngineType;
    label: string;
  }> = [
    { key: 'mapbox', label: 'Mapbox' },
    { key: 'leaflet', label: 'Leaflet' },
  ];
  protected readonly styleOptions: Array<{
    key: MapboxStyleKey;
    label: string;
  }> = [
    { key: 'satellite', label: APP_MAPBOX_STYLES.satellite.label },
    { key: 'dark', label: APP_MAPBOX_STYLES.dark.label },
    { key: 'streets', label: APP_MAPBOX_STYLES.streets.label },
  ];

  readonly mode = input<MapboxPickerMode>('picker');
  readonly center = input<MapCoordinates>(APP_MAPBOX_PICKER_DEFAULTS.center);
  readonly zoom = input<number>(APP_MAPBOX_PICKER_DEFAULTS.zoom);
  readonly markers = input<MapVenueMarker[]>([]);
  readonly mapboxToken = input<string>('');
  readonly height = input<string>(APP_MAPBOX_PICKER_DEFAULTS.height);
  readonly loading = input<boolean>(false);

  readonly selectedPoint = model<MapCoordinates | null>(null);
  readonly pointSelected = output<MapCoordinates>();
  readonly markerSelected = output<MapVenueMarker>();
  readonly locationResolved = output<MapCoordinates>();

  readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');

  readonly activeCenter = signal<MapCoordinates>(
    APP_MAPBOX_PICKER_DEFAULTS.center,
  );
  readonly preferredEngine = signal<MapEngineType>('leaflet');
  readonly activeStyle = signal<MapboxStyleKey>(
    APP_MAPBOX_PICKER_DEFAULTS.styleKey,
  );
  readonly searchQuery = signal<string>('');
  readonly searching = signal<boolean>(false);
  readonly searchResults = signal<MapSearchResult[]>([]);
  readonly locating = signal<boolean>(false);
  readonly statusMessage = signal<string>('');
  readonly mapboxActive = signal<boolean>(false);
  readonly leafletActive = signal<boolean>(false);
  readonly mapInitializing = signal<boolean>(false);

  private mapInstance: MapboxMap | null = null;
  private mapboxLib: typeof import('mapbox-gl').default | null = null;
  private venueMapMarkers: MapboxMarker[] = [];
  private selectionMapMarker: MapboxMarker | null = null;

  private leafletLib: typeof import('leaflet') | null = null;
  private leafletMap: LeafletMapType | null = null;
  private leafletTileLayers: LeafletTileLayerType[] = [];
  private leafletVenueMarkers: LeafletMarkerType[] = [];
  private leafletSelectionMarker: LeafletMarkerType | null = null;
  private initializingMap = false;

  readonly effectiveToken = computed(() => {
    const direct = this.mapboxToken().trim();
    if (direct) return direct;
    return (this.injectedToken ?? '').trim();
  });

  readonly usesLiveMapbox = computed(() =>
    this.pickerService.hasValidMapboxToken(this.effectiveToken()),
  );

  readonly activeEngineBadge = computed(() => {
    if (this.mapboxActive()) return this.texts.mapboxLiveBadge;
    if (this.leafletActive()) return this.texts.leafletLiveBadge;
    return this.texts.fallbackBadge;
  });

  readonly projectedMarkers = computed(() =>
    this.pickerService.projectMarkers(this.markers(), this.activeCenter()),
  );

  readonly projectedSelectedPin = computed(() => {
    const point = this.selectedPoint();
    if (!point) return null;
    return this.pickerService.coordinatesToRatio(point, this.activeCenter());
  });

  readonly formattedSelectedPoint = computed(() =>
    this.pickerService.formatCoordinates(this.selectedPoint()),
  );

  constructor() {
    effect(() => {
      const nextCenter = this.center();
      const zoom = this.zoom();
      untracked(() => {
        this.activeCenter.set(
          this.pickerService.normalizeCoordinates(nextCenter),
        );
        if (this.mapInstance) {
          this.mapInstance.flyTo({
            center: [nextCenter.lng, nextCenter.lat],
            zoom,
            essential: true,
          });
        }
        if (this.leafletMap) {
          this.leafletMap.setView([nextCenter.lat, nextCenter.lng], zoom);
        }
      });
    });

    effect(() => {
      const host = this.mapContainer()?.nativeElement;
      const token = this.effectiveToken();
      const engine = this.preferredEngine();
      if (host) {
        untracked(() => {
          const mapboxBlocked = Boolean(
            (globalThis as { __CANCHAPP_MAPBOX_RATE_LIMITED__?: boolean })
              .__CANCHAPP_MAPBOX_RATE_LIMITED__,
          );
          if (
            engine === 'mapbox' &&
            !mapboxBlocked &&
            this.pickerService.hasValidMapboxToken(token)
          ) {
            void this.ensureMapboxInitialized(host, token);
          } else {
            if (mapboxBlocked && engine === 'mapbox') {
              this.preferredEngine.set('leaflet');
            }
            void this.ensureLeafletInitialized(host);
          }
        });
      }
    });

    effect(() => {
      const markers = this.markers();
      const selected = this.selectedPoint();
      const isMapbox = this.mapboxActive();
      const isLeaflet = this.leafletActive();
      if (isMapbox && this.mapInstance && this.mapboxLib) {
        untracked(() => {
          this.syncMapboxMarkers(markers, selected);
        });
      } else if (isLeaflet && this.leafletMap && this.leafletLib) {
        untracked(() => {
          this.syncLeafletMarkers(markers, selected);
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyActiveMap();
  }

  private destroyActiveMap(): void {
    this.clearMapboxMarkers();
    if (this.selectionMapMarker) {
      this.selectionMapMarker.remove();
      this.selectionMapMarker = null;
    }
    if (this.mapInstance) {
      this.mapInstance.remove();
      this.mapInstance = null;
    }
    this.mapboxActive.set(false);

    this.clearLeafletMarkers();
    if (this.leafletSelectionMarker) {
      this.leafletSelectionMarker.remove();
      this.leafletSelectionMarker = null;
    }
    for (const layer of this.leafletTileLayers) {
      layer.remove();
    }
    this.leafletTileLayers = [];
    if (this.leafletMap) {
      this.leafletMap.remove();
      this.leafletMap = null;
    }
    this.leafletActive.set(false);
  }

  setEngine(engine: MapEngineType): void {
    if (this.preferredEngine() === engine) return;
    this.destroyActiveMap();
    this.preferredEngine.set(engine);
  }

  async locateUser(): Promise<void> {
    this.locating.set(true);
    try {
      const result = await this.pickerService.resolveCurrentPosition(
        this.activeCenter(),
      );
      this.activeCenter.set(result.coords);
      this.selectedPoint.set(result.coords);
      this.statusMessage.set(result.message);
      this.flyToCoordinates(result.coords, 14);
      this.locationResolved.emit(result.coords);
      this.pointSelected.emit(result.coords);
    } finally {
      this.locating.set(false);
    }
  }

  setMapStyle(styleKey: MapboxStyleKey): void {
    this.activeStyle.set(styleKey);
    if (this.mapInstance) {
      this.mapInstance.setStyle(APP_MAPBOX_STYLES[styleKey].styleUrl);
      this.mapInstance.once('style.load', () => {
        this.syncMapboxMarkers(this.markers(), this.selectedPoint());
      });
    }
    if (this.leafletMap && this.leafletLib) {
      this.applyLeafletTiles(styleKey);
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.searchQuery.set(value);
    if (!value.trim()) {
      this.searchResults.set([]);
    }
  }

  async runSearch(): Promise<void> {
    const q = this.searchQuery().trim();
    if (!q) {
      this.searchResults.set([]);
      return;
    }
    this.searching.set(true);
    try {
      const results = await this.pickerService.searchLocationsAndMarkers(
        q,
        this.markers(),
        this.effectiveToken(),
      );
      this.searchResults.set(results);
      if (results.length === 0) {
        this.statusMessage.set(`Sin resultados para "${q}".`);
      }
    } finally {
      this.searching.set(false);
    }
  }

  selectSearchResult(item: MapSearchResult): void {
    this.searchResults.set([]);
    this.searchQuery.set(item.label);
    this.activeCenter.set(item.coords);
    this.selectedPoint.set(item.coords);
    this.flyToCoordinates(item.coords, 15);
    this.statusMessage.set(`Ubicado: ${item.subtitle}`);
    if (item.kind === 'venue' && item.marker) {
      this.markerSelected.emit(item.marker);
    } else {
      this.pointSelected.emit(item.coords);
    }
  }

  jumpToPreset(preset: MapZonePreset): void {
    const normalized = this.pickerService.normalizeCoordinates(preset.coords);
    this.activeCenter.set(normalized);
    this.selectedPoint.set(normalized);
    this.flyToCoordinates(normalized, 14);
    this.statusMessage.set(`Zona enfocada: ${preset.label}`);
    this.pointSelected.emit(normalized);
  }

  private flyToCoordinates(coords: MapCoordinates, minZoom = 14): void {
    if (this.mapInstance) {
      this.mapInstance.flyTo({
        center: [coords.lng, coords.lat],
        zoom: Math.max(this.zoom(), minZoom),
        essential: true,
      });
    }
    if (this.leafletMap) {
      this.leafletMap.flyTo(
        [coords.lat, coords.lng],
        Math.max(this.zoom(), minZoom),
      );
    }
  }

  onCanvasClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const ratioX = (event.clientX - rect.left) / rect.width;
    const ratioY = (event.clientY - rect.top) / rect.height;
    const coords = this.pickerService.ratioToCoordinates(
      ratioX,
      ratioY,
      this.activeCenter(),
    );
    this.selectedPoint.set(coords);
    this.pointSelected.emit(coords);
  }

  onMarkerClick(marker: MapVenueMarker, event?: Event): void {
    event?.stopPropagation();
    this.activeCenter.set(
      this.pickerService.normalizeCoordinates({
        lat: marker.lat,
        lng: marker.lng,
      }),
    );
    this.markerSelected.emit(marker);
  }

  private async ensureMapboxInitialized(
    container: HTMLElement,
    token: string,
  ): Promise<void> {
    if (
      this.mapInstance ||
      this.initializingMap ||
      typeof window === 'undefined'
    ) {
      return;
    }
    this.initializingMap = true;
    this.mapInitializing.set(true);
    try {
      const mod = await import('mapbox-gl');
      const mapboxgl = mod.default;
      if (!mapboxgl.supported()) {
        this.mapboxActive.set(false);
        return;
      }

      mapboxgl.accessToken = token;
      const center = this.activeCenter();
      const map = new mapboxgl.Map({
        container,
        style: APP_MAPBOX_STYLES[this.activeStyle()].styleUrl,
        center: [center.lng, center.lat],
        zoom: this.zoom(),
      });

      map.addControl(new mapboxgl.NavigationControl(), 'top-right');
      map.on('click', (ev) => {
        const coords = this.pickerService.normalizeCoordinates({
          lat: ev.lngLat.lat,
          lng: ev.lngLat.lng,
        });
        this.selectedPoint.set(coords);
        this.pointSelected.emit(coords);
      });

      map.on('error', (ev) => {
        const status = (ev as { error?: { status?: number } })?.error?.status;
        if (status === 429 || status === 401 || status === 403) {
          (
            globalThis as { __CANCHAPP_MAPBOX_RATE_LIMITED__?: boolean }
          ).__CANCHAPP_MAPBOX_RATE_LIMITED__ = true;
          this.statusMessage.set(
            `Mapbox respondió ${status} (límite/cuota); cambiando automáticamente a Leaflet Satélite.`,
          );
          this.destroyActiveMap();
          this.preferredEngine.set('leaflet');
        }
      });

      this.mapboxLib = mapboxgl;
      this.mapInstance = map;
      this.mapboxActive.set(true);
      this.syncMapboxMarkers(this.markers(), this.selectedPoint());
    } catch {
      this.mapboxActive.set(false);
    } finally {
      this.initializingMap = false;
      this.mapInitializing.set(false);
    }
  }

  private async ensureLeafletInitialized(
    container: HTMLElement,
  ): Promise<void> {
    if (
      this.leafletMap ||
      this.mapInstance ||
      this.initializingMap ||
      typeof window === 'undefined' ||
      container.clientWidth === 0
    ) {
      return;
    }
    this.initializingMap = true;
    this.mapInitializing.set(true);
    try {
      const L = await import('leaflet');
      const center = this.activeCenter();
      const map = new L.LeafletMap(container, {
        center: [center.lat, center.lng],
        zoom: this.zoom(),
      });

      map.on('click', (ev) => {
        const coords = this.pickerService.normalizeCoordinates({
          lat: ev.latlng.lat,
          lng: ev.latlng.lng,
        });
        this.selectedPoint.set(coords);
        this.pointSelected.emit(coords);
      });

      this.leafletLib = L;
      this.leafletMap = map;
      this.applyLeafletTiles(this.activeStyle());
      this.leafletActive.set(true);
      this.syncLeafletMarkers(this.markers(), this.selectedPoint());
    } catch {
      this.leafletActive.set(false);
    } finally {
      this.initializingMap = false;
      this.mapInitializing.set(false);
    }
  }

  private applyLeafletTiles(styleKey: MapboxStyleKey): void {
    if (!this.leafletMap || !this.leafletLib) return;
    const L = this.leafletLib;
    for (const layer of this.leafletTileLayers) {
      layer.remove();
    }
    this.leafletTileLayers = [];

    const cfg = this.pickerService.getLeafletTileConfig(styleKey);
    const baseLayer = new L.TileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(this.leafletMap);
    this.leafletTileLayers.push(baseLayer);

    if (cfg.labelUrl) {
      const overlay = new L.TileLayer(cfg.labelUrl, {
        maxZoom: 19,
      }).addTo(this.leafletMap);
      this.leafletTileLayers.push(overlay);
    }
  }

  private clearLeafletMarkers(): void {
    for (const mk of this.leafletVenueMarkers) {
      mk.remove();
    }
    this.leafletVenueMarkers = [];
  }

  private syncLeafletMarkers(
    markers: MapVenueMarker[],
    selected: MapCoordinates | null,
  ): void {
    if (!this.leafletMap || !this.leafletLib) return;
    const L = this.leafletLib;
    const map = this.leafletMap;

    this.clearLeafletMarkers();
    for (const item of markers) {
      const icon: DivIcon = new L.DivIcon({
        className: 'leaflet-canchapp-pin',
        html: `<span style="display:inline-flex;align-items:center;gap:4px;background:#151c2c;color:#f8fafc;border:1px solid #a3e635;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;white-space:nowrap;">⚽ ${item.title}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const mk = new L.Marker([item.lat, item.lng], {
        icon,
        title: item.title,
      }).addTo(map);
      mk.on('click', () => {
        this.onMarkerClick(item);
      });
      this.leafletVenueMarkers.push(mk);
    }

    if (selected) {
      if (!this.leafletSelectionMarker) {
        const pinIcon: DivIcon = new L.DivIcon({
          className: 'leaflet-selected-pin',
          html: `<span style="font-size:22px;filter:drop-shadow(0 2px 6px #a3e635);">📍</span>`,
          iconSize: [24, 24],
          iconAnchor: [12, 24],
        });
        this.leafletSelectionMarker = new L.Marker(
          [selected.lat, selected.lng],
          {
            icon: pinIcon,
            draggable: this.mode() === 'picker',
          },
        ).addTo(map);

        if (this.mode() === 'picker') {
          this.leafletSelectionMarker.on('dragend', () => {
            const pos = this.leafletSelectionMarker?.getLatLng();
            if (!pos) return;
            const coords = this.pickerService.normalizeCoordinates({
              lat: pos.lat,
              lng: pos.lng,
            });
            this.selectedPoint.set(coords);
            this.pointSelected.emit(coords);
          });
        }
      } else {
        this.leafletSelectionMarker.setLatLng([selected.lat, selected.lng]);
      }
    }
  }

  private clearMapboxMarkers(): void {
    for (const marker of this.venueMapMarkers) {
      marker.remove();
    }
    this.venueMapMarkers = [];
  }

  private syncMapboxMarkers(
    markers: MapVenueMarker[],
    selected: MapCoordinates | null,
  ): void {
    if (!this.mapInstance || !this.mapboxLib) return;
    const map = this.mapInstance;
    const mapboxgl = this.mapboxLib;

    this.clearMapboxMarkers();
    for (const item of markers) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mapbox-venue-pin';
      el.title = item.title;
      el.textContent = '⚽';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.onMarkerClick(item);
      });

      const mk = new mapboxgl.Marker({ element: el })
        .setLngLat([item.lng, item.lat])
        .addTo(map);
      this.venueMapMarkers.push(mk);
    }

    if (selected) {
      if (!this.selectionMapMarker) {
        this.selectionMapMarker = new mapboxgl.Marker({
          color: '#A3E635',
          draggable: this.mode() === 'picker',
        })
          .setLngLat([selected.lng, selected.lat])
          .addTo(map);

        if (this.mode() === 'picker') {
          this.selectionMapMarker.on('dragend', () => {
            const pos = this.selectionMapMarker?.getLngLat();
            if (!pos) return;
            const coords = this.pickerService.normalizeCoordinates({
              lat: pos.lat,
              lng: pos.lng,
            });
            this.selectedPoint.set(coords);
            this.pointSelected.emit(coords);
          });
        }
      } else {
        this.selectionMapMarker.setLngLat([selected.lng, selected.lat]);
      }
    }
  }
}
