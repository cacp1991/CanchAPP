export const APP_GPS_MODAL_COLORS = {
  lime: '#A3E635',
  darkText: '#0B0F17',
  warning: '#F59E0B',
  error: '#EF4444',
  mutedText: '#94A3B8',
} as const;

export const APP_GPS_MODAL_TEXTS = {
  badge: 'Permiso obligatorio',
  title: 'Activa el acceso al GPS para continuar',
  description:
    'CanchApp necesita tu ubicación para mostrarte canchas cercanas, distancias reales y disponibilidad en tu zona. Hasta que concedas este permiso, la aplicación permanecerá bloqueada.',
  deniedDescription:
    'Sin el permiso de ubicación no puedes acceder a las funciones de CanchApp. Habilita el permiso de ubicación en el icono del candado/ajustes de la barra de direcciones y vuelve a intentarlo.',
  unsupportedDescription:
    'Tu navegador actual no soporta acceso a GPS. Abre CanchApp desde un navegador moderno con geolocalización habilitada.',
  allowButton: 'Permitir acceso al GPS',
  checkingButton: 'Verificando ubicación GPS…',
  retryButton: 'Reintentar permiso GPS',
  logoutButton: 'Cerrar sesión',
  deniedBannerTitle: 'Permiso de ubicación requerido',
  unsupportedBannerTitle: 'GPS no disponible',
  hints: [
    'Haz clic en "Permitir acceso al GPS" y acepta la solicitud del navegador.',
    'Si lo bloqueaste antes, activa Ubicación en los permisos del sitio y pulsa Reintentar.',
  ],
} as const;
