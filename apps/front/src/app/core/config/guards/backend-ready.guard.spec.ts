import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { StartupService } from '../services/startup.service';
import { backendReadyGuard } from './backend-ready.guard';

describe('backendReadyGuard', () => {
  it('waits for the startup check and always allows the navigation', async () => {
    const whenReady = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [{ provide: StartupService, useValue: { whenReady } }],
    });

    const result = await TestBed.runInInjectionContext(() =>
      backendReadyGuard({} as never, {} as never),
    );

    expect(whenReady).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
  });
});
