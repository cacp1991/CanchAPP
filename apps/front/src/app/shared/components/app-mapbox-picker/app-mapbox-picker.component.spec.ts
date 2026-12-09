import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAPBOX_ACCESS_TOKEN } from '../../../core/api/consts/api.const';
import { AppMapboxPicker } from './app-mapbox-picker.component';
import { APP_MAPBOX_ZONE_PRESETS } from './consts/app-mapbox-picker.const';
import { AppMapboxPickerService } from './services/app-mapbox-picker.service';

describe('AppMapboxPicker & AppMapboxPickerService', () => {
  let service: AppMapboxPickerService;
  let fixture: ComponentFixture<AppMapboxPicker>;
  let component: AppMapboxPicker;

  beforeEach(() => {
    service = new AppMapboxPickerService();
    TestBed.configureTestingModule({
      imports: [AppMapboxPicker],
      providers: [{ provide: MAPBOX_ACCESS_TOKEN, useValue: '' }],
    });
    fixture = TestBed.createComponent(AppMapboxPicker);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('validates Mapbox public tokens and formats/normalizes coordinates', () => {
    expect(service.hasValidMapboxToken('pk.eyJ1IjoiY2FuY2hhcHAifQ.123')).toBe(
      true,
    );
    expect(service.hasValidMapboxToken('sk.secret')).toBe(false);
    expect(service.hasValidMapboxToken('')).toBe(false);

    expect(service.normalizeCoordinates({ lat: 95, lng: -200 })).toEqual({
      lat: 90,
      lng: -180,
    });
    expect(service.formatCoordinates(null)).toBe('--, --');
    expect(service.formatCoordinates({ lat: 4.667, lng: -74.054 })).toBe(
      '4.66700, -74.05400',
    );
  });

  it('converts between canvas ratios and coordinates and projects markers', () => {
    const center = { lat: 4.667, lng: -74.054 };
    const atCenter = service.ratioToCoordinates(0.5, 0.5, center);
    expect(atCenter).toEqual(center);

    const topRight = service.ratioToCoordinates(1, 0, center);
    expect(topRight.lat).toBeGreaterThan(center.lat);
    expect(topRight.lng).toBeGreaterThan(center.lng);

    const projected = service.projectMarkers(
      [
        {
          id: 'v1',
          title: 'Club Hatillo',
          lat: 4.667,
          lng: -74.054,
        },
      ],
      center,
    );
    expect(projected).toHaveLength(1);
    expect(projected[0].leftPct).toBe(50);
    expect(projected[0].topPct).toBe(50);
  });

  it('resolves browser geolocation and falls back gracefully on denial or missing API', async () => {
    const successGeo = {
      getCurrentPosition: vi.fn((ok: PositionCallback) =>
        ok({
          coords: {
            latitude: 6.438,
            longitude: -75.331,
            accuracy: 10,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
            toJSON: () => ({}),
          },
          timestamp: Date.now(),
          toJSON: () => ({}),
        } as GeolocationPosition),
      ),
    };

    const resolved = await service.resolveCurrentPosition(
      { lat: 4.667, lng: -74.054 },
      successGeo,
    );
    expect(resolved.ok).toBe(true);
    expect(resolved.source).toBe('browser');
    expect(resolved.coords).toEqual({ lat: 6.438, lng: -75.331 });

    const deniedGeo = {
      getCurrentPosition: vi.fn(
        (_ok: PositionCallback, err?: PositionErrorCallback | null) =>
          err?.({
            code: 1,
            message: 'Denied',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          }),
      ),
    };
    const denied = await service.resolveCurrentPosition(
      { lat: 4.667, lng: -74.054 },
      deniedGeo,
    );
    expect(denied.ok).toBe(false);
    expect(denied.source).toBe('fallback');
    expect(denied.coords).toEqual({ lat: 4.667, lng: -74.054 });

    const missing = await service.resolveCurrentPosition(
      { lat: 5.535, lng: -73.368 },
      null,
    );
    expect(missing.ok).toBe(false);
    expect(missing.coords).toEqual({ lat: 5.535, lng: -73.368 });
  });

  it('emits pointSelected and markerSelected from component actions', async () => {
    const emittedPoints: Array<{ lat: number; lng: number }> = [];
    const emittedMarkers: string[] = [];
    component.pointSelected.subscribe((p) => emittedPoints.push(p));
    component.markerSelected.subscribe((m) => emittedMarkers.push(m.id));

    const veredaPreset = APP_MAPBOX_ZONE_PRESETS.find((p) =>
      p.id.includes('barbosa'),
    )!;
    component.jumpToPreset(veredaPreset);
    fixture.detectChanges();
    expect(component.selectedPoint()).toEqual(veredaPreset.coords);
    expect(emittedPoints).toHaveLength(1);

    component.onMarkerClick({
      id: 'm-1',
      title: 'Sede Rural',
      lat: 6.438,
      lng: -75.331,
    });
    expect(emittedMarkers).toEqual(['m-1']);

    await component.locateUser();
    expect(emittedPoints.length).toBeGreaterThanOrEqual(2);

    const canvasTarget = {
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 400,
        height: 200,
      }),
    };
    component.onCanvasClick({
      clientX: 200,
      clientY: 100,
      currentTarget: canvasTarget,
    } as unknown as MouseEvent);
    expect(component.selectedPoint()).toEqual(component.activeCenter());

    fixture.componentRef.setInput(
      'mapboxToken',
      'pk.eyJ1IjoiY2FuY2hhcHAifQ.test',
    );
    fixture.detectChanges();
    expect(component.usesLiveMapbox()).toBe(true);
    expect(component.activeStyle()).toBe('satellite');
    component.setMapStyle('dark');
    expect(component.activeStyle()).toBe('dark');
  });

  it('searches registered venues and Mapbox geocoding places', async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            id: 'place.1',
            text: 'Barbosa',
            place_name: 'Barbosa, Antioquia, Colombia',
            center: [-75.331, 6.438],
          },
        ],
      }),
    });

    const results = await service.searchLocationsAndMarkers(
      'Barbosa',
      [
        {
          id: 'v-1',
          title: 'Cancha Barbosa Norte',
          subtitle: 'Vereda El Hatillo',
          lat: 6.44,
          lng: -75.33,
        },
      ],
      'pk.eyJ1IjoiY2FuY2hhcHAifQ.test',
      fakeFetch as never,
    );

    expect(results).toHaveLength(2);
    expect(results[0].kind).toBe('venue');
    expect(results[1].kind).toBe('place');
    expect(results[1].coords).toEqual({ lat: 6.438, lng: -75.331 });

    component.selectSearchResult(results[0]);
    component.selectSearchResult(results[1]);
    expect(component.selectedPoint()).toEqual({ lat: 6.438, lng: -75.331 });

    component.setEngine('leaflet');
    component.setEngine('mapbox');
    fixture.detectChanges();
    expect(component.preferredEngine()).toBe('mapbox');
    component.setEngine('leaflet');
    fixture.detectChanges();
    expect(component.preferredEngine()).toBe('leaflet');
    expect(component.activeEngineBadge()).toBe('Mapa interactivo local');
    component.setMapStyle('streets');
    component.setMapStyle('satellite');
    expect(component.activeStyle()).toBe('satellite');

    const localFallbackSearch = await service.searchLocationsAndMarkers(
      'Barbosa',
      [],
      '',
    );
    expect(localFallbackSearch.length).toBeGreaterThan(0);

    component.onSearchInput({
      target: { value: 'Barbosa' },
    } as unknown as Event);
    await component.runSearch();
    expect(component.searchResults().length).toBeGreaterThan(0);

    component.onSearchInput({ target: { value: '' } } as unknown as Event);
    await component.runSearch();
    expect(component.searchResults()).toEqual([]);

    expect(service.getLeafletTileConfig('satellite').url).toContain(
      'arcgisonline',
    );
    expect(service.getLeafletTileConfig('streets').url).toContain(
      'openstreetmap',
    );
  });
});
