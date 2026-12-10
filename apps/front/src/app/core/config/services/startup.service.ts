import { inject, Injectable, signal } from '@angular/core';
import { API_BASE_URL } from '../../api/consts/api.const';
import { STARTUP_CONFIG } from '../consts/startup.const';
import { RuntimeConfigService } from './runtime-config.service';

/**
 * Despierta el backend antes de activar las rutas de la aplicación.
 *
 * Usa `fetch` nativo (no `HttpClient`) para que el propio health check no
 * dependa de interceptores ni de la inicialización de otros servicios. La
 * promesa se cachea: el guard de rutas y la pantalla de carga comparten el
 * mismo chequeo y no duplican peticiones.
 */
@Injectable({ providedIn: 'root' })
export class StartupService {
  private readonly runtimeConfig = inject(RuntimeConfigService, {
    optional: true,
  });
  private readonly fallbackApiBaseUrl = inject(API_BASE_URL);
  private readyPromise: Promise<boolean> | null = null;
  private lastReadyAt = 0;
  private lastReadyResult = false;
  /** `true` si el primer ping falló y el servicio entró en reintentos. */
  readonly isSlowStart = signal(false);

  private get apiBaseUrl(): string {
    return this.runtimeConfig?.isLoaded
      ? this.runtimeConfig.apiBaseUrl
      : this.fallbackApiBaseUrl;
  }

  /** URL absoluta o relativa del endpoint de salud. */
  get healthUrl(): string {
    return `${this.apiBaseUrl.replace(/\/+$/, '')}/${STARTUP_CONFIG.healthPath}`;
  }

  /**
   * Resuelve `true` cuando el backend responde 2xx.
   * Resuelve `false` si se agota `maxWaitMs` sin respuesta.
   */
  whenReady(): Promise<boolean> {
    const isStale =
      this.lastReadyAt > 0 &&
      (!this.lastReadyResult || Date.now() - this.lastReadyAt > 240_000);
    if (isStale) {
      this.readyPromise = null;
      this.lastReadyAt = 0;
      this.isSlowStart.set(false);
    }
    this.readyPromise ??= this.waitForBackend().then((ready) => {
      this.lastReadyResult = ready;
      this.lastReadyAt = Date.now();
      return ready;
    });
    return this.readyPromise;
  }

  private async waitForBackend(): Promise<boolean> {
    if (typeof fetch !== 'function') {
      return true;
    }

    const deadline = Date.now() + STARTUP_CONFIG.maxWaitMs;
    let attempt = 0;

    while (Date.now() < deadline) {
      if (await this.ping()) {
        return true;
      }
      attempt += 1;
      if (attempt === 1) {
        this.isSlowStart.set(true);
      }
      await this.sleep(STARTUP_CONFIG.retryIntervalMs);
    }

    return false;
  }

  private async ping(): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      STARTUP_CONFIG.requestTimeoutMs,
    );

    try {
      const response = await fetch(this.healthUrl, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) {
        return false;
      }
      const contentType = response.headers?.get?.('content-type') ?? '';
      if (
        contentType &&
        !contentType.toLowerCase().includes('application/json')
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }

  private sleep(delayMs: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}
