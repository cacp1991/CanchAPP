import { Injectable } from '@angular/core';

/**
 * Reglas de activación de rutas para el menú lateral compartido <app-sidebar-nav>.
 */
@Injectable()
export class AppSidebarNavService {
  /** Determina si un ítem corresponde a la ruta activa o a un segmento hijo suyo. */
  isActive(itemRoute: string, activeRoute: string): boolean {
    const cleanActive = (activeRoute || '').split('?')[0].replace(/\/+$/, '');
    const cleanItem = (itemRoute || '').replace(/\/+$/, '');

    if (!cleanActive || !cleanItem) {
      return false;
    }

    return cleanActive === cleanItem || cleanActive.startsWith(`${cleanItem}/`);
  }
}
