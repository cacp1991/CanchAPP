import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '../../api/consts/api.const';
import { STARTUP_CONFIG } from '../consts/startup.const';
import { StartupService } from './startup.service';

describe('StartupService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: API_BASE_URL,
          useValue: 'https://api.canchapp.dev/api/',
        },
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('pings /health once and caches the successful result', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    const service = TestBed.inject(StartupService);
    const first = service.whenReady();
    const second = service.whenReady();

    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.canchapp.dev/api/health',
    );
    expect(service.healthUrl).toBe('https://api.canchapp.dev/api/health');
  });

  it('returns false after the maximum wait when the backend stays down', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', fetchMock);

    const service = TestBed.inject(StartupService);
    const ready = service.whenReady();

    await vi.advanceTimersByTimeAsync(
      STARTUP_CONFIG.maxWaitMs + STARTUP_CONFIG.retryIntervalMs + 100,
    );

    await expect(ready).resolves.toBe(false);
    expect(fetchMock.mock.calls.length).toBeGreaterThan(1);
  });

  it('assumes ready when fetch is unavailable', async () => {
    vi.stubGlobal('fetch', undefined);

    const service = TestBed.inject(StartupService);

    await expect(service.whenReady()).resolves.toBe(true);
  });
});
