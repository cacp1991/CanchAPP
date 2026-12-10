/**
 * Configuración del arranque del frontend.
 *
 * Render (plan gratuito) apaga el backend tras un periodo de inactividad y el
 * primer acceso puede tardar cerca de un minuto. La pantalla de carga espera
 * hasta `maxWaitMs`; pasado ese tiempo deja entrar a la app para no bloquearla.
 */
export const STARTUP_CONFIG = {
  /** Espera máxima total antes de continuar aunque el backend no responda. */
  maxWaitMs: 60000,
  /** Pausa entre intentos del health check. */
  retryIntervalMs: 2000,
  /** Tiempo máximo de cada petición de salud. */
  requestTimeoutMs: 8000,
  /** Tiempo de gracia del ping inicial antes de mostrar la pantalla de carga. */
  showLoaderDelayMs: 600,
  /** Ruta relativa al API_BASE_URL. */
  healthPath: 'health',
} as const;
