/**
 * Constantes, textos exactos (CA-10.1 a CA-10.5) y tokens visuales
 * para la página Reservar un horario (HU-10).
 */

export const BOOKING_DEFAULT_HOURS: string[] = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
];

export const BOOKING_TEXTS = {
  brandPrefix: 'Canch',
  brandHighlight: 'App',
  pageTitle: 'Reservar un horario',
  subtitle: 'HU-10 · Disponibilidad y prevención de duplicados',
  venueLabel: 'Escenario deportivo seleccionado',
  dateLabel: 'Fecha de reserva (CA-10.2 · Bloquea fechas pasadas)',
  slotsLabel: 'Franjas horarias (CA-10.1)',
  collisionHint: 'Disponibilidad verificada en tiempo real (CA-10.3)',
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
  authRequiredTitle: 'Inicia sesión para reservar',
  authRequiredDetail:
    'Debes estar autenticado para confirmar una reserva en una cancha.',
  emptyVenueName: 'Sin escenarios cargados',
  emptyCourtName: 'Sin cancha seleccionada',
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
