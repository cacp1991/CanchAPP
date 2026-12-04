import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { resolveGoogleOAuthConfig } from './google-oauth.config';

export interface GoogleOAuthPublicConfig {
  enabled: boolean;
  clientId: string | null;
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  picture?: string;
}

@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);

  getPublicConfig(): GoogleOAuthPublicConfig {
    const config = resolveGoogleOAuthConfig();
    return {
      enabled: config.enabled,
      clientId: config.enabled ? config.clientId : null,
    };
  }

  async verifyIdToken(credential: string): Promise<VerifiedGoogleProfile> {
    const config = resolveGoogleOAuthConfig();
    if (!config.enabled) {
      throw new ServiceUnavailableException(
        'Google OAuth 2.0 no está configurado. Define GOOGLE_CLIENT_ID en apps/back/.env y reinicia el backend.',
      );
    }

    const client = new OAuth2Client(config.clientId);
    let payload:
      | {
          sub?: string;
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        }
      | undefined;

    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: config.clientId,
      });
      payload = ticket.getPayload();
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Error verificando ID Token de Google: ${detail}`);
      throw new UnauthorizedException(
        'El token de Google es inválido, expiró o el correo no está verificado.',
      );
    }

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException(
        'El token de Google es inválido, expiró o el correo no está verificado.',
      );
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    const fullName =
      (payload.name ?? '').trim() || normalizedEmail.split('@')[0];

    return {
      sub: payload.sub,
      email: normalizedEmail,
      emailVerified: true,
      fullName,
      picture: payload.picture,
    };
  }
}
