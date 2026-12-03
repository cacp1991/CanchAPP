import { describe, expect, it } from 'vitest';
import { AppService } from './app.service';

describe('AppService', () => {
  it('returns welcome API payload', () => {
    const service = new AppService();
    expect(service.getData()).toEqual({ message: 'Hello API cristian' });
  });
});
