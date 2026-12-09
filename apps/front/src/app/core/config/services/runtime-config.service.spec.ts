import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RuntimeConfigService,
  normalizeApiBaseUrl,
} from './runtime-config.service';

describe('RuntimeConfigService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads the API base URL from runtime-config.json', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ apiBaseUrl: 'https://api.canchapp.dev/api/' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const service = new RuntimeConfigService();
    await service.load();

    expect(fetchMock).toHaveBeenCalledWith('/runtime-config.json', {
      cache: 'no-store',
    });
    expect(service.apiBaseUrl).toBe('https://api.canchapp.dev/api');
  });

  it('keeps the default when the file is missing or invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      }),
    );
    const missing = new RuntimeConfigService();
    await missing.load();
    expect(missing.apiBaseUrl).toBe('/api');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ apiBaseUrl: 'not-a-url' }),
      }),
    );
    const invalid = new RuntimeConfigService();
    await invalid.load();
    expect(invalid.apiBaseUrl).toBe('/api');
  });

  it('keeps the default when fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const service = new RuntimeConfigService();
    await service.load();

    expect(service.apiBaseUrl).toBe('/api');
  });

  it('normalizes supported API base URLs', () => {
    expect(normalizeApiBaseUrl(' https://api.test/api/ ')).toBe(
      'https://api.test/api',
    );
    expect(normalizeApiBaseUrl('/backend')).toBe('/backend');
    expect(normalizeApiBaseUrl('   ')).toBe('/api');
    expect(normalizeApiBaseUrl('api')).toBe('/api');
  });
});
