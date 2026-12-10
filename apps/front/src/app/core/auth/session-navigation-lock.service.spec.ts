import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionNavigationLockService } from './session-navigation-lock.service';
import { SessionService } from './session.service';

describe('SessionNavigationLockService', () => {
  let service: SessionNavigationLockService;
  let session: SessionService;
  let router: Router;
  let replaceStateSpy: ReturnType<typeof vi.spyOn>;
  let pushStateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
    service = TestBed.inject(SessionNavigationLockService);
    replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    pushStateSpy = vi.spyOn(window.history, 'pushState');
  });

  afterEach(() => {
    service.ngOnDestroy();
    session.logout();
    replaceStateSpy.mockRestore();
    pushStateSpy.mockRestore();
    window.history.replaceState({}, '', '/');
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  });

  it('arma el bloqueo de historial en /explorar cuando hay sesión activa', () => {
    window.history.replaceState({}, '', '/explorar');
    session.login({
      id: 'u-1',
      fullName: 'Ana',
      email: 'ana@canchapp.com',
      role: 'deportista',
    });

    service.init();
    service.init(); // idempotente

    expect(replaceStateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ canchappAuthBase: true }),
      '',
      expect.any(String),
    );
    expect(pushStateSpy).toHaveBeenCalledWith(
      { canchappAuthLock: true },
      '',
      expect.any(String),
    );
  });

  it('redirige a /explorar si popstate cae en /auth estando autenticado', () => {
    window.history.replaceState({}, '', '/explorar');
    session.login({
      id: 'u-1',
      fullName: 'Ana',
      email: 'ana@canchapp.com',
      role: 'deportista',
    });
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    service.init();
    pushStateSpy.mockClear();

    window.history.replaceState({}, '', '/auth');
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));

    expect(pushStateSpy).toHaveBeenCalledWith(
      { canchappAuthLock: true },
      '',
      '/explorar',
    );
    expect(navSpy).toHaveBeenCalledWith('/explorar', { replaceUrl: true });
  });

  it('re-arma el bloqueo si popstate cae en la base de /explorar sin canchappAuthLock', () => {
    window.history.replaceState({}, '', '/explorar');
    session.login({
      id: 'u-1',
      fullName: 'Ana',
      email: 'ana@canchapp.com',
      role: 'deportista',
    });
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    service.init();
    pushStateSpy.mockClear();

    window.dispatchEvent(
      new PopStateEvent('popstate', { state: { canchappAuthBase: true } }),
    );
    expect(pushStateSpy).toHaveBeenCalledWith(
      { canchappAuthLock: true },
      '',
      expect.any(String),
    );
    expect(navSpy).not.toHaveBeenCalled();

    // Si popstate ya trae canchappAuthLock (ej. volviendo desde /reservas), no re-empuja
    pushStateSpy.mockClear();
    window.dispatchEvent(
      new PopStateEvent('popstate', { state: { canchappAuthLock: true } }),
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it('no interviene en popstate cuando no hay sesión activa', () => {
    window.history.replaceState({}, '', '/auth');
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    service.init();
    pushStateSpy.mockClear();

    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(navSpy).not.toHaveBeenCalled();
  });
});
