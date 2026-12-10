import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SessionService } from '../session.service';
import { guestOnlyGuard } from './guest-only.guard';

describe('guestOnlyGuard', () => {
  let session: SessionService;
  let router: Router;

  beforeEach(() => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    session.logout();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  });

  it('permite acceder a /auth cuando no hay sesión activa', () => {
    const result = TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBe(true);
  });

  it('redirige a /explorar cuando existe una sesión activa', () => {
    session.login({
      id: 'u-1',
      fullName: 'Jugador Demo',
      email: 'jugador@canchapp.com',
      role: 'deportista',
    });

    const result = TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/explorar');
  });
});
