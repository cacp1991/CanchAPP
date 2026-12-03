import '@angular/compiler';
import { beforeEach, describe, expect, it } from 'vitest';
import { SessionService } from './session.service';

describe('SessionService', () => {
  let service: SessionService;

  beforeEach(() => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
    service = new SessionService();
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
});
