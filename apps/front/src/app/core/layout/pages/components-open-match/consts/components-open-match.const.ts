import type {
  OpenMatchFilterOption,
  OpenMatchNavItem,
} from '../interfaz/components-open-match.interfaz';

export const OPEN_MATCH_TEXTS = {
  brandTitle: 'CanchApp',
  brandSubtitle: 'Comunidad Deportiva',
  pageTitle: 'Partidos abiertos',
  pageSubtitle: 'HU-13 · Únete a partidos activos según tu nivel',
  joinCta: 'Unirme',
  joinedCta: 'Unido ✓',
  fullCta: 'Completo',
  emptyState: 'No hay partidos abiertos para el filtro seleccionado.',
  alreadyJoinedTitle: 'Ya te uniste a este partido',
  alreadyJoinedDetail: 'Tu cupo ya está reservado en este partido (CA-13.3).',
  fullMatchTitle: 'Partido completo',
  fullMatchDetail: 'No quedan cupos disponibles en este partido (CA-13.4).',
  joinSuccessTitle: '¡Te uniste al partido!',
  authRequiredTitle: 'Inicia sesión para unirte',
  authRequiredDetail:
    'Debes iniciar sesión con tu cuenta para reservar un cupo en este partido.',
} as const;

export const OPEN_MATCH_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  joinedBtnBg: '#171F2E',
  joinedBtnText: '#FFFFFF',
  joinedBtnBorder: '#2D384D',
  fullBtnBg: '#243044',
  fullBtnText: '#94A3B8',
  fullBtnBorder: '#334155',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warnAccent: '#F59E0B',
  warnBg: 'rgba(245, 158, 11, 0.12)',
} as const;

export const OPEN_MATCH_FILTERS: OpenMatchFilterOption[] = [
  { id: 'all', label: 'Todos' },
  { id: 'padel', label: 'Pádel' },
  { id: 'futbol', label: 'Fútbol' },
  { id: 'tenis', label: 'Tenis' },
  { id: 'voleibol', label: 'Voleibol' },
  { id: 'joined', label: 'Mis partidos' },
];

export const OPEN_MATCH_SIDEBAR_NAV: OpenMatchNavItem[] = [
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
];
