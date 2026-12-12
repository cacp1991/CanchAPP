import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SESSION_INACTIVITY_TIMEOUT_MS,
  SessionService,
} from './session.service';

describe('SessionService', () => {
  let service: SessionService;

  beforeEach(() => {
    vi.useFakeTimers();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
    service = new SessionService();
  });

  afterEach(() => {
    service.logout();
    vi.useRealTimers();
  });

  it('debe iniciar sin sesión activa', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAdmin()).toBe(false);
  });

  it('debe activar sesión para deportista y administrador y limpiar al cerrar sesión', () => {
    service.login({
      id: 'demo-1',
      fullName: 'Deportista Demo',
      email: 'deportista@canchapp.com',
      role: 'deportista',
    });
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(false);

    service.login({
      id: 'demo-admin',
      fullName: 'Administrador Demo',
      email: 'admin@canchapp.com',
      role: 'admin',
    });
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('debe cerrar sesión automáticamente tras 15 minutos de inactividad y reiniciar el contador con actividad', () => {
    const onExpired = vi.fn();
    service.setOnSessionExpired(onExpired);

    service.login({
      id: 'demo-1',
      fullName: 'Deportista Demo',
      email: 'deportista@canchapp.com',
      role: 'deportista',
    });

    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(service.isAuthenticated()).toBe(true);

    service.recordActivity(Date.now());
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(service.isAuthenticated()).toBe(true);
    expect(onExpired).not.toHaveBeenCalled();

    vi.advanceTimersByTime(5 * 60 * 1000);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('debe detectar expiración mediante checkInactivity si el tiempo transcurrió en segundo plano', () => {
    const onExpired = vi.fn();
    service.setOnSessionExpired(onExpired);

    const start = Date.now();
    service.login({
      id: 'demo-2',
      fullName: 'Admin Demo',
      email: 'admin@canchapp.com',
      role: 'admin',
    });

    expect(service.checkInactivity(start + 5 * 60 * 1000)).toBe(false);
    expect(service.isAuthenticated()).toBe(true);

    expect(
      service.checkInactivity(start + SESSION_INACTIVITY_TIMEOUT_MS + 1000),
    ).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });
});
