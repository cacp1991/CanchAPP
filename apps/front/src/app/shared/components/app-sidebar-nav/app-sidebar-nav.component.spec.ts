import '@angular/compiler';
import { beforeEach, describe, expect, it } from 'vitest';
import { APP_SIDEBAR_NAV_ITEMS } from './consts/app-sidebar-nav.const';
import { AppSidebarNavService } from './services/app-sidebar-nav.service';

describe('AppSidebarNavService', () => {
  let service: AppSidebarNavService;

  beforeEach(() => {
    service = new AppSidebarNavService();
  });

  it('debe definir los 7 ítems del menú lateral en el orden exacto solicitado', () => {
    expect(APP_SIDEBAR_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Inicio',
      'Explorar',
      'Mis reservas',
      'Partidos abiertos',
      'Reservar',
      'Torneos',
      'Administración',
    ]);

    expect(APP_SIDEBAR_NAV_ITEMS.map((item) => item.route)).toEqual([
      '/auth',
      '/explorar',
      '/reservas',
      '/partidos',
      '/reservar',
      '/torneos',
      '/admin',
    ]);
  });

  it('debe identificar rutas exactas e hijas como activas', () => {
    expect(service.isActive('/torneos', '/torneos')).toBe(true);
    expect(service.isActive('/reservar', '/reservar/padel-zona-t-c2')).toBe(
      true,
    );
    expect(service.isActive('/auth', '/auth/recuperar')).toBe(true);
    expect(service.isActive('/explorar', '/partidos')).toBe(false);
    expect(service.isActive('/reservar', '/reservas')).toBe(false);
  });
});
