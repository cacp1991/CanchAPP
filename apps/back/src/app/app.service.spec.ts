import { describe, expect, it } from 'vitest';
import { AppService } from './app.service';

describe('AppService', () => {
  it('returns welcome API payload', () => {
    const service = new AppService();
    expect(service.getData()).toEqual({ message: 'Hello API cristian' });
  });

  it('returns a healthy status payload for Render and the frontend warmup', () => {
    const service = new AppService();
    const health = service.getHealth();

    expect(health.status).toBe('ok');
    expect(health.service).toBe('canchapp-back');
    expect(health.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(Date.parse(health.timestamp))).toBe(false);
  });
});
