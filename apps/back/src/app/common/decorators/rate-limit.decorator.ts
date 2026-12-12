import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_META_KEY = 'canchapp:rate_limit';

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  keyPrefix?: string;
}

/**
 * Configura un límite de solicitudes por ventana temporal sobre un endpoint o controlador.
 */
export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_META_KEY, options);
