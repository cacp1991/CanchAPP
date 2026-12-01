import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { appRoutes } from './app.routes';

describe('appRoutes', () => {
  it('defines auth, forgot-password, and main shell routes', () => {
    const topPaths = appRoutes.map((route) => route.path);
    expect(topPaths).toContain('auth');
    expect(topPaths).toContain('auth/forgot-password');
    expect(topPaths).toContain('');
    expect(topPaths).toContain('**');
  });

  it('defines all feature routes inside the shell including guarded admin', () => {
    const shellRoute = appRoutes.find((route) => route.path === '');
    const childPaths = (shellRoute?.children ?? []).map((child) => child.path);
    expect(childPaths).toEqual([
      '',
      'home',
      'explore',
      'bookings',
      'bookings/new',
      'notifications',
      'matches',
      'tournaments',
      'profile',
      'admin',
    ]);

    const adminRoute = shellRoute?.children?.find(
      (child) => child.path === 'admin',
    );
    expect(adminRoute?.canActivate?.length).toBe(1);
  });
});
