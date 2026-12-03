import type {
  TournamentFilterOption,
  TournamentItem,
  TournamentNavItem,
} from '../interfaz/components-tournaments.interfaz';

export const TOURNAMENTS_TEXTS = {
  brandTitle: 'CanchApp',
  brandSubtitle: 'Torneos & Ligas',
  pageTitle: 'Torneos',
  pageSubtitle: 'HU-14 · Inscripción abierta y cupos en tiempo real',
  prizePrefix: '🏆 Premio ',
  enrollCta: 'Inscribirme',
  enrolledCta: 'Inscrito ✓',
  closedCta: 'Cupos agotados',
  emptyState: 'No hay torneos para el filtro seleccionado.',
  alreadyEnrolledTitle: 'Ya estás inscrito',
  alreadyEnrolledDetail:
    'No es posible realizar doble inscripción en el mismo torneo (CA-14.3).',
  closedTitle: 'Inscripciones cerradas',
  closedDetail: 'Este torneo alcanzó el máximo de cupos disponibles (CA-14.4).',
  enrollSuccessTitle: 'Inscripción confirmada',
} as const;

export const TOURNAMENTS_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  badgeOpenBg: '#EF4444',
  badgeClosedBg: '#334155',
  badgeClosedText: '#94A3B8',
  enrolledBtnBg: '#171F2E',
  enrolledBtnText: '#FFFFFF',
  enrolledBtnBorder: '#2D384D',
  closedBtnBg: '#1E293B',
  closedBtnText: '#64748B',
  closedBtnBorder: '#334155',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warnAccent: '#F59E0B',
  warnBg: 'rgba(245, 158, 11, 0.12)',
} as const;

export const TOURNAMENT_FILTERS: TournamentFilterOption[] = [
  { id: 'all', label: 'Todos' },
  { id: 'padel', label: 'Pádel' },
  { id: 'tenis', label: 'Tenis' },
  { id: 'futbol', label: 'Fútbol' },
  { id: 'enrolled', label: 'Inscritos' },
];

export const TOURNAMENT_SIDEBAR_NAV: TournamentNavItem[] = [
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

export const INITIAL_TOURNAMENTS: TournamentItem[] = [
  {
    id: 'TRN-01',
    title: 'Copa Nocturna de Pádel',
    discipline: 'padel',
    sportIcon: '🏓',
    prizeAmount: 3000000,
    dateLabel: '15 Nov',
    venue: 'Pádel Club Zona T',
    slotsRemaining: 6,
    maxSlots: 16,
    enrolled: true,
    imageUrl: 'assets/images/tournament-padel.png',
  },
  {
    id: 'TRN-02',
    title: 'Open Tenis Usaquén',
    discipline: 'tenis',
    sportIcon: '🎾',
    prizeAmount: 5000000,
    dateLabel: '22 Nov',
    venue: 'Arena Usaquén',
    slotsRemaining: 12,
    maxSlots: 24,
    enrolled: false,
    imageUrl: 'assets/images/tournament-tenis.png',
  },
  {
    id: 'TRN-03',
    title: 'Relámpago F5 Bogotá',
    discipline: 'futbol',
    sportIcon: '⚽',
    prizeAmount: 2500000,
    dateLabel: '29 Nov',
    venue: 'Golazo F5 Chicó',
    slotsRemaining: 3,
    maxSlots: 12,
    enrolled: false,
    imageUrl: 'assets/images/tournament-futbol.png',
  },
];
