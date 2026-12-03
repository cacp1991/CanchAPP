import { Injectable } from '@angular/core';
import type {
  AppBottomNavInputs,
  AppBottomNavItem,
} from '../interfaz/app-bottom-nav.interfaz';
import { APP_BOTTOM_NAV_DEFAULTS } from '../consts/app-bottom-nav.const';
import { APP_BOTTOM_NAV_ITEMS } from '../consts/app-bottom-nav.const';

/**
 * Servicio de lógica reutilizable para <app-bottom-nav>.
 * Encapsula el filtrado de ítems por rol y el cálculo de estados activos.
 */
@Injectable()
export class AppBottomNavService {
  /** Filtra los ítems según si el usuario es administrador */
  filterItems(isAdmin: boolean): AppBottomNavItem[] {
    if (isAdmin) return APP_BOTTOM_NAV_ITEMS;
    return APP_BOTTOM_NAV_ITEMS.filter((item) => !item.adminOnly);
  }

  /** Indica si un ítem es la ruta activa */
  isActive(itemRoute: string, activeRoute: string): boolean {
    return itemRoute === activeRoute;
  }

  /** Resuelve el color de un ítem según si está activo */
  resolveItemColor(
    isActive: boolean,
    inputs: Partial<AppBottomNavInputs>,
  ): string {
    return isActive
      ? (inputs['activeColor'] ?? APP_BOTTOM_NAV_DEFAULTS['activeColor'])
      : '#94A3B8';
  }
}
