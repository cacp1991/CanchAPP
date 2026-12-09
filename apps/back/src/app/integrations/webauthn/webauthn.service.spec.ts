import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveWebAuthnConfig } from './webauthn.config';
import { WebAuthnService } from './webauthn.service';

const mocks = vi.hoisted(() => ({
  generateRegistrationOptions: vi.fn(),
  verifyRegistrationResponse: vi.fn(),
  generateAuthenticationOptions: vi.fn(),
  verifyAuthenticationResponse: vi.fn(),
}));

vi.mock('@simplewebauthn/server', () => mocks);

describe('WebAuthnService & webauthn.config', () => {
  const envSnapshot = { ...process.env };
  let service: WebAuthnService;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.WEBAUTHN_RP_NAME = 'CanchApp';
    process.env.WEBAUTHN_RP_ID = 'localhost';
    process.env.WEBAUTHN_ORIGIN = 'http://localhost:4200';
    service = new WebAuthnService();
  });

  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  it('resolves WebAuthn config defaults and comma-separated origins', () => {
    expect(resolveWebAuthnConfig({})).toEqual({
      rpName: 'CanchApp',
      rpID: 'localhost',
      expectedOrigins: ['http://localhost:4200', 'http://127.0.0.1:4200'],
    });

    expect(
      resolveWebAuthnConfig({
        WEBAUTHN_RP_NAME: '  CanchApp Prod  ',
        WEBAUTHN_RP_ID: 'app.canchapp.co',
        WEBAUTHN_ORIGIN: 'https://app.canchapp.co, https://canchapp.co',
      }),
    ).toEqual({
      rpName: 'CanchApp Prod',
      rpID: 'app.canchapp.co',
      expectedOrigins: ['https://app.canchapp.co', 'https://canchapp.co'],
    });
  });

  it('generates and verifies WebAuthn registration options', async () => {
    mocks.generateRegistrationOptions.mockResolvedValueOnce({
      challenge: 'reg-challenge',
    });
    const opts = await service.createRegistrationOptions({
      userId: 'u-1',
      userEmail: 'ana@gmail.com',
      userDisplayName: 'Ana',
      excludeCredentialIds: ['cred-old'],
    });
    expect(opts.challenge).toBe('reg-challenge');
    expect(mocks.generateRegistrationOptions).toHaveBeenCalledWith(
      expect.objectContaining({
        rpID: 'localhost',
        userName: 'ana@gmail.com',
        excludeCredentials: [{ id: 'cred-old' }],
      }),
    );

    const keyBytes = Uint8Array.from([1, 2, 3, 4]);
    mocks.verifyRegistrationResponse.mockResolvedValueOnce({
      verified: true,
      registrationInfo: {
        credential: {
          id: 'cred-new',
          publicKey: keyBytes,
          counter: 0,
          transports: ['internal'],
        },
      },
    });
    const verified = await service.verifyRegistration(
      {
        id: 'cred-new',
        rawId: 'cred-new',
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: 'cdj',
          attestationObject: 'att',
          transports: ['internal'],
        },
      },
      'reg-challenge',
    );
    expect(verified.credentialId).toBe('cred-new');
    expect(verified.publicKeyBase64Url).toBe(
      Buffer.from(keyBytes).toString('base64url'),
    );

    mocks.verifyRegistrationResponse.mockResolvedValueOnce({ verified: false });
    await expect(
      service.verifyRegistration(
        {
          id: 'cred-new',
          rawId: 'cred-new',
          type: 'public-key',
          clientExtensionResults: {},
          response: { clientDataJSON: 'cdj', attestationObject: 'att' },
        },
        'reg-challenge',
      ),
    ).rejects.toThrow(BadRequestException);

    mocks.verifyRegistrationResponse.mockRejectedValueOnce(
      new Error('bad att'),
    );
    await expect(
      service.verifyRegistration(
        {
          id: 'cred-new',
          rawId: 'cred-new',
          type: 'public-key',
          clientExtensionResults: {},
          response: { clientDataJSON: 'cdj', attestationObject: 'att' },
        },
        'reg-challenge',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('generates and verifies WebAuthn authentication responses', async () => {
    mocks.generateAuthenticationOptions.mockResolvedValueOnce({
      challenge: 'auth-challenge',
    });
    const authOpts = await service.createAuthenticationOptions([
      { id: 'cred-1', transports: ['internal'] },
    ]);
    expect(authOpts.challenge).toBe('auth-challenge');

    mocks.verifyAuthenticationResponse.mockResolvedValueOnce({
      verified: true,
      authenticationInfo: { newCounter: 2 },
    });
    const okAuth = await service.verifyAuthentication(
      {
        id: 'cred-1',
        rawId: 'cred-1',
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: 'cdj',
          authenticatorData: 'ad',
          signature: 'sig',
        },
      },
      'auth-challenge',
      {
        id: 'cred-1',
        publicKeyBase64Url: Buffer.from([1, 2, 3]).toString('base64url'),
        counter: 1,
        transports: ['internal'],
      },
    );
    expect(okAuth).toEqual({ verified: true, newCounter: 2 });

    mocks.verifyAuthenticationResponse.mockRejectedValueOnce(
      new Error('bad sig'),
    );
    await expect(
      service.verifyAuthentication(
        {
          id: 'cred-1',
          rawId: 'cred-1',
          type: 'public-key',
          clientExtensionResults: {},
          response: {
            clientDataJSON: 'cdj',
            authenticatorData: 'ad',
            signature: 'sig',
          },
        },
        'auth-challenge',
        {
          id: 'cred-1',
          publicKeyBase64Url: Buffer.from([1, 2, 3]).toString('base64url'),
          counter: 1,
        },
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});
