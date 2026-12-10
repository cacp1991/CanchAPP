import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../session.service';

/**
 * Impide que un usuario con sesión activa vuelva a las rutas de login/recuperación.
 * Solo permite acceder a `/auth` tras cerrar sesión explícitamente.
 */
export const guestOnlyGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  if (session.isAuthenticated()) {
    return inject(Router).createUrlTree(['/explorar']);
  }
  return true;
};
