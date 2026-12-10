import { inject, Injectable, NgZone, OnDestroy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { SessionService } from './session.service';

interface AuthHistoryState {
  canchappAuthBase?: boolean;
  canchappAuthLock?: boolean;
  [key: string]: unknown;
}

/**
 * Mantiene al usuario autenticado en el inicio (`/explorar`) cuando presiona
 * el botón "Atrás" del navegador, impidiendo volver a `/auth` sin cerrar sesión.
 */
@Injectable({ providedIn: 'root' })
export class SessionNavigationLockService implements OnDestroy {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly ngZone = inject(NgZone);

  private initialized = false;
  private routerSub: Subscription | null = null;

  init(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    this.routerSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event) => {
        if (
          this.session.isAuthenticated() &&
          this.isHomePath(this.normalizePath(event.urlAfterRedirects))
        ) {
          this.armHomeHistoryLock();
        }
      });

    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', this.handlePopState);
      if (
        this.session.isAuthenticated() &&
        this.isHomePath(this.normalizePath(window.location.pathname))
      ) {
        this.armHomeHistoryLock();
      }
    }
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
    this.routerSub = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', this.handlePopState);
    }
    this.initialized = false;
  }

  private armHomeHistoryLock(): void {
    if (typeof window === 'undefined' || !window.history) {
      return;
    }
    const currentState = (window.history.state ?? {}) as AuthHistoryState;
    if (currentState.canchappAuthLock) {
      return;
    }
    window.history.replaceState(
      { ...currentState, canchappAuthBase: true },
      '',
      window.location.href,
    );
    window.history.pushState(
      { canchappAuthLock: true },
      '',
      window.location.href,
    );
  }

  private readonly handlePopState = (event: PopStateEvent): void => {
    if (!this.session.isAuthenticated() || typeof window === 'undefined') {
      return;
    }

    const path = this.normalizePath(window.location.pathname);
    if (path === '/auth' || path.startsWith('/auth/') || path === '/') {
      window.history.pushState({ canchappAuthLock: true }, '', '/explorar');
      this.ngZone.run(() => {
        void this.router.navigateByUrl('/explorar', { replaceUrl: true });
      });
      return;
    }

    const state = (event.state ?? {}) as AuthHistoryState;
    if (this.isHomePath(path) && !state.canchappAuthLock) {
      window.history.pushState(
        { canchappAuthLock: true },
        '',
        window.location.href,
      );
    }
  };

  private isHomePath(path: string): boolean {
    return path === '/explorar';
  }

  private normalizePath(url: string): string {
    const withoutQuery = url.split('?')[0]?.split('#')[0] ?? '/';
    const trimmed = withoutQuery.replace(/\/+$/, '');
    return trimmed || '/';
  }
}
