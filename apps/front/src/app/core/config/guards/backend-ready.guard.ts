import { inject } from '@angular/core';
import { CanActivateChildFn } from '@angular/router';
import { StartupService } from '../services/startup.service';

/**
 * Retrasa la activación de cualquier ruta hasta que el backend responda.
 *
 * Así la página de login no dispara peticiones (Google, disciplinas, etc.)
 * mientras Render todavía está despertando. Siempre devuelve `true`: si el
 * backend no responde dentro del timeout, la app entra igualmente para que el
 * usuario pueda ver el estado y reintentar.
 */
export const backendReadyGuard: CanActivateChildFn = async () => {
  await inject(StartupService).whenReady();
  return true;
};
