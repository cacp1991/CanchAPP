import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

export const DEFAULT_CORS_ORIGINS: string[] = [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
];

export const CORS_ALLOWED_METHODS: string[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
];

export const CORS_ALLOWED_HEADERS: string[] = ['Content-Type', 'Authorization'];

/**
 * Indica si un origen está permitido.
 *
 * Acepta coincidencias exactas y patrones con `*` para dominios de preview:
 * `https://canchapp.vercel.app,https://canchapp-*.vercel.app`.
 */
export function isOriginAllowed(
  origin: string,
  allowedOrigins: readonly string[],
): boolean {
  return allowedOrigins.some((pattern) => {
    const normalized = pattern.trim().replace(/\/+$/, '');
    if (!normalized) {
      return false;
    }
    if (normalized === '*') {
      return true;
    }
    if (!normalized.includes('*')) {
      return normalized === origin;
    }

    const escaped = normalized.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped.replace(/\*/g, '.*')}$`);
    return regex.test(origin);
  });
}

/**
 * Construye la política CORS explícita para consumir las 13 APIs desde el frontend Angular.
 */
export function buildCorsOptions(envOrigins?: string): CorsOptions {
  const configured = (envOrigins ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const allowedOrigins =
    configured.length > 0 ? configured : DEFAULT_CORS_ORIGINS;

  return {
    origin: (origin, callback) => {
      if (!origin || isOriginAllowed(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    methods: CORS_ALLOWED_METHODS,
    allowedHeaders: CORS_ALLOWED_HEADERS,
    credentials: true,
    optionsSuccessStatus: 204,
  };
}
