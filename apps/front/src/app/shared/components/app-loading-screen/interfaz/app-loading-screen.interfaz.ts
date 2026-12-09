/**
 * Contratos del componente <app-loading-screen>.
 * La pantalla de carga es autónoma: recibe el estado del backend y emite
 * `dismissed` cuando termina su animación de salida.
 */

/** Fases visuales del arranque de la aplicación. */
export type AppLoadingScreenPhase = 'connecting' | 'slow' | 'ready' | 'offline';

/** Datos que recibe el servicio para resolver el mensaje visible. */
export interface AppLoadingScreenMessageInputs {
  /** Porcentaje actual de la barra (0-100). */
  progress: number;
  /** El health check respondió correctamente. */
  ready: boolean;
  /** El chequeo terminó (con éxito o por timeout). */
  finished: boolean;
  /** Mensaje base configurable desde el componente. */
  message: string;
}
