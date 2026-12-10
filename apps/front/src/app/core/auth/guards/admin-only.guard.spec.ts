import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SessionService } from '../session.service';
import { adminOnlyGuard } from './admin-only.guard';

describe('adminOnlyGuard', () => {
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

  it('redirige a /auth cuando no hay sesión activa', () => {
    const result = TestBed.runInInjectionContext(() =>
      adminOnlyGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/auth');
  });

  it('redirige a /explorar cuando el usuario autenticado es deportista', () => {
    session.login({
      id: 'u-1',
      fullName: 'Deportista Demo',
      email: 'deportista@canchapp.co',
      role: 'deportista',
    });

    const result = TestBed.runInInjectionContext(() =>
      adminOnlyGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/explorar');
  });

  it('permite acceder cuando el usuario autenticado es administrador', () => {
    session.login({
      id: 'adm-1',
      fullName: 'Admin CanchApp',
      email: 'admin1@canchapp.co',
      role: 'admin',
    });

    const result = TestBed.runInInjectionContext(() =>
      adminOnlyGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBe(true);
  });
});
