import type {
  AppBottomNavInputs,
  AppBottomNavItem,
} from '../interfaz/app-bottom-nav.interfaz';

/**
 * Valores por defecto y constantes del componente <app-bottom-nav>.
 */

export const APP_BOTTOM_NAV_DEFAULTS: Required<
  Omit<AppBottomNavInputs, 'activeRoute'>
> = {
  activeColor: '#A3E635',
  isAdmin: false,
  unreadCount: 0,
  variant: 'bar',
};

/** Ítems predeterminados de la barra inferior */
export const APP_BOTTOM_NAV_ITEMS: AppBottomNavItem[] = [
  { label: 'Inicio', route: '/', icon: 'pi pi-home' },
  { label: 'Explorar', route: '/explorar', icon: 'pi pi-compass' },
  { label: 'Reservas', route: '/reservas', icon: 'pi pi-calendar' },
  { label: 'Perfil', route: '/perfil', icon: 'pi pi-user', adminOnly: true },
];
