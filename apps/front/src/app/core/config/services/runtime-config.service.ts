import { Injectable } from '@angular/core';
import {
  DEFAULT_API_BASE_URL,
  RUNTIME_CONFIG_URL,
} from '../consts/runtime-config.const';
import type { RuntimeConfig } from '../interfaz/runtime-config.interfaz';

/**
 * Carga `/runtime-config.json` antes de arrancar la app.
 *
 * En Vercel el archivo se genera desde la variable `API_BASE_URL`; en local
 * queda el valor por defecto `/api` y el proxy de desarrollo apunta a NestJS.
 */
@Injectable({ providedIn: 'root' })
export class RuntimeConfigService {
  private apiBaseUrlValue = DEFAULT_API_BASE_URL;
  private loaded = false;

  get apiBaseUrl(): string {
    return this.apiBaseUrlValue;
  }

  get isLoaded(): boolean {
    return this.loaded;
  }

  async load(): Promise<void> {
    if (typeof fetch !== 'function') {
      return;
    }

    try {
      const response = await fetch(RUNTIME_CONFIG_URL, { cache: 'no-store' });
      if (!response.ok) {
        return;
      }

      const payload: unknown = await response.json();
      if (!isRuntimeConfig(payload)) {
        return;
      }

      const trimmed = payload.apiBaseUrl.trim().replace(/\/+$/, '');
      const isValid =
        trimmed.length > 0 &&
        (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed));
      if (!isValid) {
        return;
      }

      this.apiBaseUrlValue = trimmed;
      this.loaded = true;
    } catch {
      // Sin configuración remota, la app sigue usando `/api`.
    }
  }
}

function isRuntimeConfig(value: unknown): value is RuntimeConfig {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['apiBaseUrl'] === 'string'
  );
}

export function normalizeApiBaseUrl(value: string): string {
  const normalized = value.trim().replace(/\/+$/, '');
  if (!normalized) {
    return DEFAULT_API_BASE_URL;
  }

  if (normalized.startsWith('/') || /^https?:\/\//i.test(normalized)) {
    return normalized;
  }

  return DEFAULT_API_BASE_URL;
}
