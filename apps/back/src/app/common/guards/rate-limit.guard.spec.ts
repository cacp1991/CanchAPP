import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RateLimitGuard } from './rate-limit.guard';

function makeContext(ip = '127.0.0.1', path = '/api/demo-seed/bootstrap') {
  const headers: Record<string, string | number> = {};
  return {
    headers,
    context: {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ ip, path, headers: {} }),
        getResponse: () => ({
          setHeader: (name: string, value: string | number) => {
            headers[name] = value;
          },
        }),
      }),
    } as unknown as ExecutionContext,
  };
}

describe('RateLimitGuard', () => {
  let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
  let guard: RateLimitGuard;

  beforeEach(() => {
    vi.useFakeTimers();
    reflector = { getAllAndOverride: vi.fn() };
    guard = new RateLimitGuard(reflector as unknown as Reflector);
  });

  afterEach(() => {
    guard.reset();
    vi.useRealTimers();
  });

  it('permite la petición cuando el endpoint no tiene metadatos @RateLimit', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    const { context } = makeContext();
    expect(guard.canActivate(context)).toBe(true);
  });

  it('permite hasta el límite configurado y bloquea con HTTP 429 + Retry-After al excederlo', () => {
    reflector.getAllAndOverride.mockReturnValue({
      limit: 2,
      windowMs: 60_000,
      keyPrefix: 'demo-seed',
    });

    const first = makeContext('10.0.0.1');
    expect(guard.canActivate(first.context)).toBe(true);
    expect(first.headers['X-RateLimit-Remaining']).toBe(1);

    const second = makeContext('10.0.0.1');
    expect(guard.canActivate(second.context)).toBe(true);
    expect(second.headers['X-RateLimit-Remaining']).toBe(0);

    const third = makeContext('10.0.0.1');
    try {
      guard.canActivate(third.context);
      expect.unreachable('Debió lanzar HttpException 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
      expect(third.headers['Retry-After']).toBeGreaterThan(0);
    }

    // Otra IP mantiene su propio cupo
    const otherIp = makeContext('10.0.0.2');
    expect(guard.canActivate(otherIp.context)).toBe(true);

    // Al expirar la ventana se reinicia el contador
    vi.advanceTimersByTime(61_000);
    const afterWindow = makeContext('10.0.0.1');
    expect(guard.canActivate(afterWindow.context)).toBe(true);
  });

  it('soporta x-forwarded-for en arreglo o texto', () => {
    reflector.getAllAndOverride.mockReturnValue({
      limit: 1,
      windowMs: 30_000,
    });

    const ctxForwarded = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' },
        }),
        getResponse: () => ({}),
      }),
    } as unknown as ExecutionContext;
    expect(guard.canActivate(ctxForwarded)).toBe(true);

    const ctxArray = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { 'x-forwarded-for': ['198.51.100.7'] },
        }),
        getResponse: () => ({}),
      }),
    } as unknown as ExecutionContext;
    expect(guard.canActivate(ctxArray)).toBe(true);
  });
});
