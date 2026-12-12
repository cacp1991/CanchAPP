import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../session.service';

/**
 * Restringe el acceso a rutas de administración exclusivamente a usuarios con rol `admin`.
 * Los usuarios deportistas son redirigidos a `/explorar` y los no autenticados a `/auth`.
 */
export const adminOnlyGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (session.isAuthenticated() && session.isAdmin()) {
    return true;
  }
  if (session.isAuthenticated()) {
    return router.createUrlTree(['/explorar']);
  }
  return router.createUrlTree(['/auth']);
};
