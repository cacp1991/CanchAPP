import type { AppSidebarNavItem } from '../interfaz/app-sidebar-nav.interfaz';

export const APP_SIDEBAR_NAV_DEFAULTS = {
  brandTitle: 'CanchApp',
  brandSubtitle: 'Comunidad Deportiva',
} as const;

export const APP_SIDEBAR_NAV_ITEMS: AppSidebarNavItem[] = [
  { id: 'inicio', label: 'Inicio', icon: 'pi-home', route: '/auth' },
  { id: 'explorar', label: 'Explorar', icon: 'pi-compass', route: '/explorar' },
  {
    id: 'mis-reservas',
    label: 'Mis reservas',
    icon: 'pi-calendar',
    route: '/reservas',
  },
  {
    id: 'partidos-abiertos',
    label: 'Partidos abiertos',
    icon: 'pi-users',
    route: '/partidos',
  },
  { id: 'reservar', label: 'Reservar', icon: 'pi-clock', route: '/reservar' },
  { id: 'torneos', label: 'Torneos', icon: 'pi-trophy', route: '/torneos' },
  {
    id: 'administracion',
    label: 'Administración',
    icon: 'pi-sliders-h',
    route: '/admin',
  },
];
