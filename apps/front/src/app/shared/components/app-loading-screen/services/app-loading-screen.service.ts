import { Injectable } from '@angular/core';
import type {
  AppLoadingScreenMessageInputs,
  AppLoadingScreenPhase,
} from '../interfaz/app-loading-screen.interfaz';
import {
  APP_LOADING_SCREEN_DEFAULTS,
  APP_LOADING_SCREEN_STATUS_MESSAGES,
} from '../consts/app-loading-screen.const';

/**
 * Lógica testeable de la pantalla de carga.
 *
 * La barra es intencionalmente falsa: avanza rápido al principio y se frena
 * cerca del final para dar tiempo a que Render despierte el backend. Cuando
 * el health check responde, el componente la completa al 100 %.
 */
@Injectable()
export class AppLoadingScreenService {
  /**
   * Calcula el porcentaje de la barra para el tiempo transcurrido.
   * Usa una curva ease-out cúbica y luego un crecimiento muy lento.
   */
  computeFakeProgress(elapsedMs: number, softDurationMs: number): number {
    const elapsed = Math.max(0, elapsedMs);
    const softDuration = Math.max(1, softDurationMs);
    const ratio = Math.min(1, elapsed / softDuration);
    const eased = 1 - Math.pow(1 - ratio, 3);
    const { startProgress, progressCap } = APP_LOADING_SCREEN_DEFAULTS;

    let value = startProgress + (progressCap - startProgress) * eased;

    if (elapsed > softDuration) {
      const creep = Math.min(3, ((elapsed - softDuration) / 10000) * 3);
      value += creep;
    }

    return Math.round(Math.min(99, Math.max(startProgress, value)));
  }

  /** Determina la fase que se muestra al usuario. */
  resolvePhase(
    progress: number,
    ready: boolean,
    finished: boolean,
  ): AppLoadingScreenPhase {
    if (ready) {
      return 'ready';
    }
    if (finished) {
      return 'offline';
    }
    return progress >= 85 ? 'slow' : 'connecting';
  }

  /** Resuelve el mensaje visible según el estado del backend. */
  resolveMessage(inputs: AppLoadingScreenMessageInputs): string {
    const phase = this.resolvePhase(
      inputs.progress,
      inputs.ready,
      inputs.finished,
    );
    if (phase === 'ready') {
      return APP_LOADING_SCREEN_STATUS_MESSAGES.ready;
    }
    if (phase === 'offline') {
      return APP_LOADING_SCREEN_STATUS_MESSAGES.offline;
    }
    if (phase === 'slow') {
      return APP_LOADING_SCREEN_STATUS_MESSAGES.slow;
    }
    return inputs.message;
  }
}
