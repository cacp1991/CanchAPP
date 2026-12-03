import type { BookingVenueOption } from '../interfaz/components-book-a-time-slot.interfaz';

/**
 * Constantes, escenarios, franjas horarias y textos exactos (CA-10.1 a CA-10.5)
 * para la página Reservar un horario (HU-10).
 */

export const BOOKING_VENUES: BookingVenueOption[] = [
  {
    id: 'padel-zona-t-c2',
    label: 'Pádel Club Zona T — Cancha 2 Cubierta ($ 90.000)',
    venue: 'Pádel Club Zona T',
    court: 'Cancha 2 Cubierta',
    priceCop: 90000,
  },
  {
    id: 'golazo-chico-norte',
    label: 'Golazo F5 Chicó — Cancha Sintética Norte ($ 120.000)',
    venue: 'Golazo F5 Chicó',
    court: 'Cancha Sintética Norte',
    priceCop: 120000,
  },
  {
    id: 'arena-usaquen-polvo',
    label: 'Arena Usaquén — Court Central Polvo ($ 85.000)',
    venue: 'Arena Usaquén',
    court: 'Court Central Polvo',
    priceCop: 85000,
  },
  {
    id: 'swing-lab-trackman',
    label: 'Swing Lab Golf — Bahía TrackMan 1 ($ 140.000)',
    venue: 'Swing Lab Golf',
    court: 'Bahía TrackMan 1',
    priceCop: 140000,
  },
];

export const BOOKING_BASE_HOURS: string[] = [
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
];

export const BOOKING_INITIAL_OCCUPIED: string[] = ['16:00', '20:00'];

export const BOOKING_COLLISION_SIMULATED_HOUR = '22:00';

export const BOOKING_NAV_ITEMS: Array<{
  label: string;
  route: string;
  icon: string;
}> = [
  { label: 'Inicio', route: '/', icon: 'pi pi-home' },
  { label: 'Explorar', route: '/explorar', icon: 'pi pi-compass' },
  { label: 'Reservas', route: '/reservas', icon: 'pi pi-calendar' },
  { label: 'Administración', route: '/perfil', icon: 'pi pi-user' },
];

export const BOOKING_TEXTS = {
  brandPrefix: 'Canch',
  brandHighlight: 'App',
  pageTitle: 'Reservar un horario',
  subtitle: 'HU-10 · Disponibilidad y prevención de duplicados',
  venueLabel: 'Escenario deportivo seleccionado',
  dateLabel: 'Fecha de reserva (CA-10.2 · Bloquea fechas pasadas)',
  slotsLabel: 'Franjas horarias (CA-10.1)',
  collisionHint: '22:00 simula colisión (CA-10.3)',
  occupiedSublabel: 'Ocupado',
  collisionTitle: 'CA-10.3: «Este horario ya fue reservado. Elige otro»',
  summaryHeading: 'RESUMEN DE LA RESERVA (CA-10.4)',
  summaryVenue: 'Sede:',
  summaryCourt: 'Cancha:',
  summaryDateTime: 'Fecha y Hora:',
  summaryTotal: 'Valor total:',
  confirmedTitle: '«¡Reserva confirmada!» (CA-10.5)',
  viewMyReservations: 'Ver Mis Reservas',
  confirmButton: 'Confirmar Reserva',
  pastDateTitle: 'Fecha no válida',
  pastDateDetail: 'No es posible reservar en fechas pasadas.',
  missingSlotTitle: 'Selecciona un horario disponible',
  missingSlotDetail:
    'Debes elegir una franja horaria libre antes de confirmar.',
} as const;

export const BOOKING_ERROR_MAPS = {
  bookingDate: {
    required: 'Este campo es obligatorio',
    pastDate: 'No se permiten fechas pasadas para reservar',
  },
} as const;

export const BOOKING_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  warningAccent: '#EAB308',
  warningBg: 'rgba(234, 179, 8, 0.14)',
  successAccent: '#22C55E',
  successBg: 'rgba(16, 185, 129, 0.14)',
  errorAccent: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.12)',
} as const;
