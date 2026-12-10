import { afterEach, describe, expect, it, vi } from 'vitest';
import { GpsPermissionService } from './gps-permission.service';

describe('GpsPermissionService', () => {
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  function mockNavigator(config: {
    geolocation?: Partial<Geolocation> | null;
    permissionsQuery?: (descriptor: PermissionDescriptor) => Promise<{ state: PermissionState }>;
  }): void {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        geolocation: config.geolocation ?? undefined,
        permissions: config.permissionsQuery
          ? { query: config.permissionsQuery }
          : undefined,
      },
      configurable: true,
    });
  }

  it('marks unsupported when geolocation API is unavailable', async () => {
    mockNavigator({ geolocation: null });
    const service = new GpsPermissionService();

    const state = await service.checkInitialPermission();
    expect(state).toBe('unsupported');
    expect(service.isGranted()).toBe(false);
    expect(service.errorMessage()).toBeTruthy();

    const reqState = await service.requestPermission();
    expect(reqState).toBe('unsupported');
  });

  it('sets prompt state when permission is prompt and grants when getCurrentPosition succeeds', async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) => {
      ok({
        coords: { latitude: 4.65, longitude: -74.05 },
      } as GeolocationPosition);
    });
    mockNavigator({
      geolocation: { getCurrentPosition },
      permissionsQuery: vi.fn().mockResolvedValue({ state: 'prompt' }),
    });

    const service = new GpsPermissionService();
    expect(await service.checkInitialPermission()).toBe('prompt');
    expect(service.isGranted()).toBe(false);

    expect(await service.requestPermission()).toBe('granted');
    expect(service.isGranted()).toBe(true);
    expect(service.coords()).toEqual({ lat: 4.65, lng: -74.05 });

    // Already granted short-circuits
    expect(await service.checkInitialPermission()).toBe('granted');
  });

  it('auto-validates silently when browser permission is already granted', async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) => {
      ok({
        coords: { latitude: 6.24, longitude: -75.56 },
      } as GeolocationPosition);
    });
    mockNavigator({
      geolocation: { getCurrentPosition },
      permissionsQuery: vi.fn().mockResolvedValue({ state: 'granted' }),
    });

    const service = new GpsPermissionService();
    const state = await service.checkInitialPermission();

    expect(state).toBe('granted');
    expect(service.coords()).toEqual({ lat: 6.24, lng: -75.56 });
  });

  it('handles denied permission state and geolocation errors, and resets cleanly', async () => {
    const getCurrentPosition = vi.fn(
      (_ok: PositionCallback, err?: PositionErrorCallback) => {
        err?.({ code: 1 } as GeolocationPositionError);
      },
    );
    mockNavigator({
      geolocation: { getCurrentPosition },
      permissionsQuery: vi.fn().mockResolvedValue({ state: 'denied' }),
    });

    const service = new GpsPermissionService();
    expect(await service.checkInitialPermission()).toBe('denied');
    expect(service.errorMessage()).toContain('bloqueado');

    expect(await service.requestPermission()).toBe('denied');
    expect(service.errorMessage()).toContain('permitir el acceso al GPS');

    service.reset();
    expect(service.status()).toBe('unknown');
    expect(service.coords()).toBeNull();
    expect(service.errorMessage()).toBeNull();
  });
});
