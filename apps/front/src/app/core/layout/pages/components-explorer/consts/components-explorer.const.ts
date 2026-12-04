import type {
  ExplorerGpsMode,
  ExplorerNavItem,
} from '../interfaz/components-explorer.interfaz';

export const EXPLORER_TEXTS = {
  brandTitle: 'CanchApp',
  brandSubtitle: 'Explora y reserva',
  pageTitle: 'Explorar',
  matchesPill: 'Partidos',
  tournamentsPill: 'Torneos',
  searchPlaceholder: 'Busca sede, barrio o ciudad',
  gpsActiveTitle: 'Ubicación GPS activa',
  gpsAltTitle: 'Ubicación: Norte de Bogotá',
  gpsSubtitle: 'Clubes ordenados de menor a mayor distancia',
  gpsChangeCta: 'Cambiar',
  clubsTitle: 'Clubes disponibles',
  reserveCta: 'Reserva aquí',
  disciplinesTitle: 'Disciplinas',
  disciplinesMeta: 'Catálogo en tiempo real (RF3 · CA-07.2)',
  clearFilterCta: 'Limpiar filtro',
  openMatchesCta: 'Ver partidos abiertos',
  emptyClubsTitle: 'Sin clubes coincidentes',
  emptyClubsDetail:
    'No encontramos clubes disponibles para tu búsqueda o disciplina seleccionada.',
  notifEmptyTitle: 'Sin notificaciones pendientes',
  notifEmptyDetail:
    'No tienes alertas nuevas sin leer en este momento.',
  notifGuestDetail:
    'Inicia sesión para consultar tus notificaciones y recordatorios.',
  notifActionLabel: 'Ver reservas',
  gpsModalTitle: 'Cambiar zona de búsqueda',
  gpsModalMessage:
    'Alterna entre tu ubicación GPS actual y la zona Norte de Bogotá para recalcular distancias hacia los clubes.',
  gpsConfirmLabel: 'Aplicar zona',
  gpsCancelLabel: 'Cancelar',
} as const;

export const EXPLORER_GPS_COORDS: Record<
  ExplorerGpsMode,
  { lat: number; lng: number }
> = {
  gps: { lat: 4.667, lng: -74.054 },
  north: { lat: 4.711, lng: -74.03 },
};

export const EXPLORER_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  pillBg: '#141925',
  pillBorder: '#263147',
  infoAccent: '#A3E635',
  infoBg: 'rgba(163, 230, 53, 0.12)',
} as const;

export const EXPLORER_SIDEBAR_NAV: ExplorerNavItem[] = [
  { id: 'explorar', label: 'Explorar', icon: 'pi-compass', route: '/explorar' },
  {
    id: 'partidos',
    label: 'Partidos abiertos',
    icon: 'pi-users',
    route: '/partidos',
  },
  { id: 'torneos', label: 'Torneos', icon: 'pi-trophy', route: '/torneos' },
  { id: 'reservar', label: 'Reservar', icon: 'pi-clock', route: '/reservar' },
  {
    id: 'reservas',
    label: 'Mis reservas',
    icon: 'pi-calendar',
    route: '/reservas',
  },
  {
    id: 'admin',
    label: 'Administración',
    icon: 'pi-sliders-h',
    route: '/admin',
  },
  { id: 'auth', label: 'Iniciar sesión', icon: 'pi-sign-in', route: '/auth' },
];
