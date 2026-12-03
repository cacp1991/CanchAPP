import type {
  ExplorerClubItem,
  ExplorerDisciplineItem,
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
  disciplinesMeta: '10 deportes (RF3 · CA-07.2)',
  clearFilterCta: 'Limpiar filtro',
  openMatchesCta: 'Ver partidos abiertos',
  emptyClubsTitle: 'Sin clubes coincidentes',
  emptyClubsDetail:
    'No encontramos clubes disponibles para tu búsqueda o disciplina seleccionada.',
  notifBannerTitle: 'Notificaciones activas',
  notifBannerDetail:
    'Tienes 1 cupo confirmado en Copa Nocturna de Pádel y reservas próximas por revisar.',
  notifActionLabel: 'Ver reservas',
  gpsModalTitle: 'Cambiar zona de búsqueda',
  gpsModalMessage:
    'Alterna entre tu ubicación GPS actual y la zona Norte de Bogotá para recalcular distancias hacia los clubes.',
  gpsConfirmLabel: 'Aplicar zona',
  gpsCancelLabel: 'Cancelar',
} as const;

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

export const INITIAL_EXPLORER_CLUBS: ExplorerClubItem[] = [
  {
    id: 'CLB-01',
    courtId: 'padel-zona-t-c2',
    disciplineId: 'padel',
    disciplineLabel: 'Pádel',
    distanceKm: 1.2,
    altDistanceKm: 3.4,
    name: 'Pádel Club Zona T',
    courtLabel: 'Cancha 2 Cubierta',
    neighborhood: 'Zona T, Chapinero',
    city: 'Bogotá',
    priceCop: 90000,
  },
  {
    id: 'CLB-02',
    courtId: 'swing-lab-trackman',
    disciplineId: 'golf',
    disciplineLabel: 'Simulador de golf',
    distanceKm: 1.9,
    altDistanceKm: 2.8,
    name: 'Swing Lab Golf',
    courtLabel: 'Bahía TrackMan 1',
    neighborhood: 'Parque 93',
    city: 'Bogotá',
    priceCop: 140000,
  },
  {
    id: 'CLB-03',
    courtId: 'golazo-chico-norte',
    disciplineId: 'futbol',
    disciplineLabel: 'Fútbol',
    distanceKm: 2.4,
    altDistanceKm: 1.5,
    name: 'Golazo F5 Chicó',
    courtLabel: 'Cancha Sintética Norte',
    neighborhood: 'Chicó Norte',
    city: 'Bogotá',
    priceCop: 120000,
  },
  {
    id: 'CLB-04',
    courtId: 'arena-usaquen-polvo',
    disciplineId: 'tenis',
    disciplineLabel: 'Tenis',
    distanceKm: 3.8,
    altDistanceKm: 0.9,
    name: 'Arena Usaquén',
    courtLabel: 'Court Central Polvo',
    neighborhood: 'Usaquén',
    city: 'Bogotá',
    priceCop: 85000,
  },
];

export const EXPLORER_DISCIPLINES: ExplorerDisciplineItem[] = [
  {
    id: 'tenis',
    label: 'Tenis',
    icon: '🎾',
    imageUrl: 'assets/images/tournament-tenis.png',
  },
  {
    id: 'padel',
    label: 'Pádel',
    icon: '🏓',
    imageUrl: 'assets/images/tournament-padel.png',
  },
  {
    id: 'futbol',
    label: 'Fútbol',
    icon: '⚽',
    imageUrl: 'assets/images/tournament-futbol.png',
  },
  {
    id: 'squash',
    label: 'Squash',
    icon: '🟡',
    imageUrl: 'assets/images/discipline-squash.png',
  },
  {
    id: 'voleibol',
    label: 'Voleibol',
    icon: '🏐',
    imageUrl: 'assets/images/match-voleibol.png',
  },
  {
    id: 'voley-playa',
    label: 'Vóley playa',
    icon: '🏖️',
    imageUrl: 'assets/images/discipline-beach-volley.png',
  },
  {
    id: 'golf',
    label: 'Simulador de golf',
    icon: '⛳',
    imageUrl: 'assets/images/discipline-golf.png',
  },
  {
    id: 'bolirana',
    label: 'Bolirana',
    icon: '🐸',
    imageUrl: 'assets/images/discipline-bolirana.png',
  },
  {
    id: 'yoga',
    label: 'Yoga',
    icon: '🧘',
    imageUrl: 'assets/images/discipline-yoga.png',
  },
  {
    id: 'ping-pong',
    label: 'Ping pong',
    icon: '🏓',
    imageUrl: 'assets/images/discipline-pingpong.png',
  },
];
