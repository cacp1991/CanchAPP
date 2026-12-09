import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { resolveWebAuthnConfig } from './webauthn.config';

export interface VerifiedWebAuthnRegistration {
  credentialId: string;
  publicKeyBase64Url: string;
  counter: number;
  transports: string[];
}

export interface StoredWebAuthnCredential {
  id: string;
  publicKeyBase64Url: string;
  counter: number;
  transports?: string[];
}

export interface VerifiedWebAuthnAuthentication {
  verified: boolean;
  newCounter: number;
}

@Injectable()
export class WebAuthnService {
  private readonly logger = new Logger(WebAuthnService.name);

  async createRegistrationOptions(params: {
    userId: string;
    userEmail: string;
    userDisplayName: string;
    excludeCredentialIds?: string[];
  }): Promise<PublicKeyCredentialCreationOptionsJSON> {
    const config = resolveWebAuthnConfig();
    return generateRegistrationOptions({
      rpName: config.rpName,
      rpID: config.rpID,
      userName: params.userEmail,
      userID: Uint8Array.from(new TextEncoder().encode(params.userId)),
      userDisplayName: params.userDisplayName,
      attestationType: 'none',
      excludeCredentials: (params.excludeCredentialIds ?? []).map((id) => ({
        id,
      })),
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
    });
  }

  async verifyRegistration(
    response: RegistrationResponseJSON,
    expectedChallenge: string,
  ): Promise<VerifiedWebAuthnRegistration> {
    const config = resolveWebAuthnConfig();
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response,
        expectedChallenge,
        expectedOrigin: config.expectedOrigins,
        expectedRPID: config.rpID,
        requireUserVerification: true,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Error verificando registro WebAuthn: ${detail}`);
      throw new BadRequestException(
        'No se pudo validar la credencial biométrica del dispositivo.',
      );
    }

    if (!verification.verified || !verification.registrationInfo) {
      throw new BadRequestException(
        'La verificación biométrica del dispositivo no fue completada.',
      );
    }

    const { credential } = verification.registrationInfo;
    return {
      credentialId: credential.id,
      publicKeyBase64Url: Buffer.from(credential.publicKey).toString(
        'base64url',
      ),
      counter: credential.counter,
      transports: response.response.transports ??
        credential.transports ?? ['internal'],
    };
  }

  async createAuthenticationOptions(
    allowCredentials: Array<{ id: string; transports?: string[] }>,
  ): Promise<PublicKeyCredentialRequestOptionsJSON> {
    const config = resolveWebAuthnConfig();
    return generateAuthenticationOptions({
      rpID: config.rpID,
      userVerification: 'required',
      allowCredentials: allowCredentials.map((cred) => ({
        id: cred.id,
        transports: cred.transports,
      })),
    });
  }

  async verifyAuthentication(
    response: AuthenticationResponseJSON,
    expectedChallenge: string,
    stored: StoredWebAuthnCredential,
  ): Promise<VerifiedWebAuthnAuthentication> {
    const config = resolveWebAuthnConfig();
    try {
      const verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge,
        expectedOrigin: config.expectedOrigins,
        expectedRPID: config.rpID,
        requireUserVerification: true,
        credential: {
          id: stored.id,
          publicKey: Uint8Array.from(
            Buffer.from(stored.publicKeyBase64Url, 'base64url'),
          ),
          counter: stored.counter,
          transports: stored.transports,
        },
      });

      return {
        verified: verification.verified,
        newCounter: verification.authenticationInfo.newCounter,
      };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Error verificando firma WebAuthn: ${detail}`);
      throw new UnauthorizedException(
        'La firma biométrica no es válida para este dispositivo.',
      );
    }
  }
}
