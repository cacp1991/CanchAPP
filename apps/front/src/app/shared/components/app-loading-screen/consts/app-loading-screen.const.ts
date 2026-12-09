/**
 * Valores por defecto y textos del componente <app-loading-screen>.
 * Centralizados para ajustar la duración del arranque sin tocar la lógica.
 */

export const APP_LOADING_SCREEN_DEFAULTS = {
  /** Nombre de la marca (se muestra en dos tonos). */
  title: 'Canch',
  highlight: 'App',
  message: 'Estamos encendiendo el servidor',
  hint: 'El primer acceso del día puede tardar hasta un minuto mientras Render despierta el backend.',
  /** Tiempo mínimo en pantalla, aunque el backend responda de inmediato. */
  minDurationMs: 5200,
  /** Tiempo en el que la barra falsa alcanza su meseta (~96 %). */
  softDurationMs: 6500,
  /** Intervalo de actualización de la barra. */
  tickMs: 80,
  /** Pausa mostrando el 100 % antes de desvanecerse. */
  completeHoldMs: 320,
  /** Duración del fundido de salida. */
  fadeMs: 420,
  /** Progreso inicial para que la barra nunca arranque vacía. */
  startProgress: 4,
  /** Tope de la barra mientras el backend no confirma que está listo. */
  progressCap: 96,
} as const;

/** Etiquetas estáticas de la pantalla. */
export const APP_LOADING_SCREEN_LABELS = {
  progress: 'Despertando servicios',
  footnote: 'Hecho para jugar · CanchApp',
  loadingAria: 'Cargando CanchApp',
} as const;

/** Mensajes según la fase del arranque. */
export const APP_LOADING_SCREEN_STATUS_MESSAGES = {
  slow: 'El servidor está despertando. Estamos esperando su respuesta…',
  ready: 'Servidor listo. Entrando a CanchApp…',
  offline: 'No pudimos confirmar el servidor. Entrando de todas formas…',
} as const;
