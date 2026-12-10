import { Injectable } from '@angular/core';
import type { AppSidebarNavItem } from '../interfaz/app-sidebar-nav.interfaz';

/**
 * Reglas de activación de rutas y visibilidad por rol para el menú lateral <app-sidebar-nav>.
 */
@Injectable()
export class AppSidebarNavService {
  /** Filtra los ítems del menú lateral según el rol del usuario. */
  filterItems(
    items: AppSidebarNavItem[],
    isAdmin: boolean,
  ): AppSidebarNavItem[] {
    if (isAdmin) {
      return items;
    }
    return items.filter((item) => !item.adminOnly);
  }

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
