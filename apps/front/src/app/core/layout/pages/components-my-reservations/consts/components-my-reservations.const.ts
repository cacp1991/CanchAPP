import type {
  ReservationBadgeStyle,
  ReservationFilter,
  ReservationItem,
  ReservationStatus,
} from '../interfaz/components-my-reservations.interfaz';

/**
 * Constantes, datos iniciales del mockup (RES-901..RES-904), regla de 2 horas
 * y estilos de badges para la página Mis Reservas (HU-11).
 */

export const MY_RESERVATIONS_MIN_CANCEL_MINUTES = 120;

export const MY_RESERVATIONS_INITIAL_DATA: ReservationItem[] = [
  {
    id: 'RES-901',
    discipline: 'Pádel',
    venue: 'Pádel Club Zona T',
    court: 'Cancha 2 Cubierta',
    scheduleLabel: '2026-11-15 a las 19:00',
    priceCop: 90000,
    status: 'Cancelada',
    minutesUntilStart: 0,
  },
  {
    id: 'RES-902',
    discipline: 'Fútbol',
    venue: 'Golazo F5 Chicó',
    court: 'Cancha Sintética Norte',
    scheduleLabel: '2026-11-16 a las 20:00',
    priceCop: 120000,
    status: 'Pendiente de pago',
    minutesUntilStart: 1440,
  },
  {
    id: 'RES-903',
    discipline: 'Tenis',
    venue: 'Arena Usaquén',
    court: 'Court Central Polvo',
    scheduleLabel: 'Hoy a las 16:00 (Inicia en 1h)',
    priceCop: 85000,
    status: 'Confirmada',
    minutesUntilStart: 60,
  },
  {
    id: 'RES-904',
    discipline: 'Simulador de golf',
    venue: 'Swing Lab Golf',
    court: 'Bahía TrackMan 1',
    scheduleLabel: '2026-11-02 a las 10:00',
    priceCop: 140000,
    status: 'Cancelada',
    minutesUntilStart: 0,
  },
];

export const MY_RESERVATIONS_BADGE_STYLES: Record<
  ReservationStatus,
  ReservationBadgeStyle
> = {
  Confirmada: {
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(34, 197, 94, 0.45)',
    text: '#22C55E',
  },
  'Pendiente de pago': {
    bg: 'rgba(234, 179, 8, 0.14)',
    border: 'rgba(234, 179, 8, 0.45)',
    text: '#EAB308',
  },
  Cancelada: {
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.45)',
    text: '#F87171',
  },
};

export const MY_RESERVATIONS_FILTERS: Array<{
  label: string;
  value: ReservationFilter;
}> = [
  { label: 'Todas', value: 'all' },
  { label: 'Confirmada', value: 'Confirmada' },
  { label: 'Pendiente', value: 'Pendiente de pago' },
  { label: 'Cancelada', value: 'Cancelada' },
];

export const MY_RESERVATIONS_NAV_ITEMS: Array<{
  label: string;
  route: string;
  icon: string;
}> = [
  { label: 'Inicio', route: '/', icon: 'pi pi-home' },
  { label: 'Explorar', route: '/explorar', icon: 'pi pi-compass' },
  { label: 'Reservas', route: '/reservas', icon: 'pi pi-calendar' },
  { label: 'Administración', route: '/perfil', icon: 'pi pi-user' },
];

export const MY_RESERVATIONS_TEXTS = {
  brandPrefix: 'Canch',
  brandHighlight: 'App',
  pageTitle: 'Mis reservas',
  subtitle: 'HU-11 · Consulta de estados y cancelación',
  newButton: '+ Nueva',
  cancelEnabledHint: 'Cancelación habilitada (> 2h antes)',
  cancelBlockedHint:
    'Solo se puede cancelar hasta 2 horas antes del inicio (CA-11.3)',
  cancelButton: 'Cancelar reserva',
  emptyList: 'No tienes reservas en este estado.',
  cancelModalTitle: '¿Seguro que quieres cancelar esta reserva?',
  cancelModalMessage:
    'Al confirmar, el estado cambiará a Cancelada y la franja volverá a estar disponible (CA-11.4).',
  cancelModalConfirm: 'Sí, cancelar reserva',
  cancelModalCancel: 'Conservar',
  newModalTitle: 'Crear nueva reserva rápida',
  newModalMessage:
    'Se agregará una reserva confirmada para Pádel Club Zona T · Cancha 3 Cristal (Mañana 18:00 · $ 95.000).',
  newModalConfirm: 'Confirmar reserva',
  newModalCancel: 'Cerrar',
  cancelSuccessTitle: 'Reserva cancelada',
  cancelSuccessDetail:
    'El estado cambió a Cancelada y la franja horaria fue liberada inmediatamente.',
  cancelBlockedTitle: 'Cancelación no permitida',
  newSuccessTitle: '¡Reserva confirmada!',
  newSuccessDetail: 'Tu nueva reserva ya aparece en el listado.',
  kpiTotal: 'Total reservas',
  kpiConfirmed: 'Confirmadas',
  kpiPending: 'Pendientes de pago',
  kpiCancelled: 'Canceladas',
} as const;

export const MY_RESERVATIONS_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  cancelEnabledBg: '#3D1520',
  cancelEnabledText: '#FCA5A5',
  cancelEnabledBorder: 'rgba(239, 68, 68, 0.5)',
  cancelDisabledBg: '#253147',
  cancelDisabledText: '#94A3B8',
  cancelDisabledBorder: '#334155',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warningAccent: '#EAB308',
  warningBg: 'rgba(234, 179, 8, 0.14)',
  dangerAccent: '#EF4444',
} as const;
