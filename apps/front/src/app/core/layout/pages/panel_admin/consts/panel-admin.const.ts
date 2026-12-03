import type { DisciplineOption } from '../interfaz/panel-admin.interfaz';

/**
 * Constantes, catálogo de 10 disciplinas (HU-07), textos exactos y tokens
 * del Panel Exclusivo de Administración del Club (HU-15 y HU-16).
 */

export const PANEL_ADMIN_DISCIPLINES: DisciplineOption[] = [
  { label: 'Tenis', value: 'Tenis' },
  { label: 'Pádel', value: 'Pádel' },
  { label: 'Fútbol', value: 'Fútbol' },
  { label: 'Squash', value: 'Squash' },
  { label: 'Voleibol', value: 'Voleibol' },
  { label: 'Vóley playa', value: 'Vóley playa' },
  { label: 'Simulador de golf', value: 'Simulador de golf' },
  { label: 'Bolirana', value: 'Bolirana' },
  { label: 'Yoga', value: 'Yoga' },
  { label: 'Ping pong', value: 'Ping pong' },
];

export const PANEL_ADMIN_NAV_ITEMS: Array<{
  label: string;
  route: string;
  icon: string;
}> = [
  { label: 'Inicio', route: '/', icon: 'pi pi-home' },
  { label: 'Explorar', route: '/explorar', icon: 'pi pi-compass' },
  { label: 'Reservas', route: '/reservas', icon: 'pi pi-calendar' },
  { label: 'Administración', route: '/perfil', icon: 'pi pi-user' },
];

export const PANEL_ADMIN_TEXTS = {
  brandPrefix: 'Canch',
  brandHighlight: 'App',
  roleBadge: 'Rol Exclusivo Administrador (CA-15.4)',
  pageTitle: 'Administración del Club',
  desktopSubtitle:
    'Gestiona escenarios deportivos, tarifas horarias y torneos del club.',
  catalogLink: 'Ver catálogo',
  kpiCourts: 'Canchas registradas',
  kpiTournaments: 'Torneos publicados',
  kpiDisciplines: 'Disciplinas activas',
  recentActivityTitle: 'Publicados en esta sesión',
  courtSectionTitle: 'HU-15 · Registrar cancha, horarios y tarifas',
  courtNameLabel: 'Nombre de la cancha (obligatorio)',
  courtNamePlaceholder: 'Cancha 3 Cristal Panorámica',
  disciplineLabel: 'Disciplina',
  venueLabel: 'Sede',
  venuePlaceholder: 'Pádel Club Zona T',
  scheduleLabel: 'Horario de atención',
  schedulePlaceholder: '06:00 - 23:00',
  rateLabel: 'Tarifa por hora COP (> 0)',
  ratePlaceholder: '95000',
  courtSubmit: 'Guardar cancha',
  courtSuccess: 'Cancha guardada',
  courtDuplicateError: 'Ya existe una cancha con ese nombre en la misma sede',
  tournamentSectionTitle: 'HU-16 · Crear un torneo (2 a 64 cupos)',
  tournamentNameLabel: 'Nombre del torneo',
  tournamentNamePlaceholder: 'Copa Fin de Año CanchApp',
  eventDateLabel: 'Fecha futura (CA-16.2)',
  eventDatePlaceholder: 'dd/mm/aaaa',
  prizeLabel: 'Premio económico',
  prizePlaceholder: '$4.000.000',
  slotsLabel: 'Cupos (Entero 2 a 64)',
  slotsPlaceholder: '16',
  tournamentSubmit: 'Publicar torneo',
  tournamentSuccess:
    'Torneo publicado en la sección Torneos con sus cupos disponibles.',
  catalogModalTitle: 'Catálogo publicado del club',
  catalogConfirmLabel: 'Ir a preview',
  catalogCancelLabel: 'Cerrar',
} as const;

export const PANEL_ADMIN_LIMITS = {
  minRate: 1,
  minSlots: 2,
  maxSlots: 64,
} as const;

export const PANEL_ADMIN_ERROR_MAPS = {
  courtName: {
    required: 'Este campo es obligatorio',
  },
  venue: {
    required: 'Este campo es obligatorio',
  },
  schedule: {
    required: 'Este campo es obligatorio',
  },
  hourlyRate: {
    required: 'Este campo es obligatorio',
    positiveNumber: 'La tarifa por hora debe ser un número mayor a 0',
  },
  tournamentName: {
    required: 'Este campo es obligatorio',
  },
  eventDate: {
    required: 'Este campo es obligatorio',
    futureDate: 'La fecha del evento debe ser posterior al día actual',
  },
  prize: {
    required: 'Este campo es obligatorio',
  },
  slots: {
    required: 'Este campo es obligatorio',
    integerRange: 'Ingresa un número entero entre 2 y 64 cupos',
  },
} as const;

export const PANEL_ADMIN_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  white: '#FFFFFF',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  errorAccent: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.12)',
} as const;
