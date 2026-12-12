import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  RATE_LIMIT_META_KEY,
  RateLimitOptions,
} from '../decorators/rate-limit.decorator';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

interface RequestLike {
  ip?: string;
  path?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ResponseLike {
  setHeader?: (name: string, value: string | number) => void;
}

/**
 * Guard in-memory por IP y ruta para limitar ráfagas en endpoints costosos o de simulación.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_META_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!options) {
      return true;
    }

    const http = context.switchToHttp();
    const req = http.getRequest<RequestLike>();
    const res = http.getResponse<ResponseLike>();

    const now = Date.now();
    this.pruneExpired(now);

    const key = `${options.keyPrefix ?? req?.path ?? 'route'}:${this.resolveClientIp(req)}`;
    const existing = this.buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      res?.setHeader?.('X-RateLimit-Limit', options.limit);
      res?.setHeader?.(
        'X-RateLimit-Remaining',
        Math.max(0, options.limit - 1),
      );
      return true;
    }

    if (existing.count >= options.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      res?.setHeader?.('X-RateLimit-Limit', options.limit);
      res?.setHeader?.('X-RateLimit-Remaining', 0);
      res?.setHeader?.('Retry-After', retryAfterSeconds);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Límite de solicitudes alcanzado. Intenta nuevamente en ${retryAfterSeconds}s.`,
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    res?.setHeader?.('X-RateLimit-Limit', options.limit);
    res?.setHeader?.(
      'X-RateLimit-Remaining',
      Math.max(0, options.limit - existing.count),
    );
    return true;
  }

  reset(): void {
    this.buckets.clear();
  }

  private resolveClientIp(req?: RequestLike): string {
    const forwarded = req?.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    if (Array.isArray(forwarded) && forwarded[0]) {
      return forwarded[0].trim();
    }
    return req?.ip?.trim() || 'local';
  }

  private pruneExpired(now: number): void {
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
