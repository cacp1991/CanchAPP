import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveGoogleOAuthConfig } from './google-oauth.config';
import { GoogleOAuthService } from './google-oauth.service';

const verifyIdTokenMock = vi.fn();

vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdTokenMock;
  },
}));

describe('GoogleOAuthService & google-oauth.config', () => {
  const envSnapshot = { ...process.env };
  let service: GoogleOAuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GOOGLE_CLIENT_ID = '123456-test.apps.googleusercontent.com';
    service = new GoogleOAuthService();
  });

  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  it('resolves config and returns public clientId safely', () => {
    expect(
      resolveGoogleOAuthConfig({
        GOOGLE_CLIENT_ID: '  "http://abc.apps.googleusercontent.com/"  ',
      }),
    ).toEqual({
      clientId: 'abc.apps.googleusercontent.com',
      enabled: true,
    });

    expect(resolveGoogleOAuthConfig({})).toEqual({
      clientId: '',
      enabled: false,
    });

    expect(service.getPublicConfig()).toEqual({
      enabled: true,
      clientId: '123456-test.apps.googleusercontent.com',
    });

    delete process.env.GOOGLE_CLIENT_ID;
    expect(service.getPublicConfig()).toEqual({
      enabled: false,
      clientId: null,
    });
  });

  it('verifies valid Google ID token with name or email-prefix fallback', async () => {
    verifyIdTokenMock.mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'Jugador@Gmail.com',
        email_verified: true,
        name: 'Laura Gómez',
        picture: 'https://example.com/avatar.png',
      }),
    });

    const profile = await service.verifyIdToken('valid.jwt.token');
    expect(profile).toEqual({
      sub: 'google-sub-123',
      email: 'jugador@gmail.com',
      emailVerified: true,
      fullName: 'Laura Gómez',
      picture: 'https://example.com/avatar.png',
    });

    verifyIdTokenMock.mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-456',
        email: 'deportista@gmail.com',
        email_verified: true,
      }),
    });

    const fallbackProfile = await service.verifyIdToken('valid.jwt.token.2');
    expect(fallbackProfile.fullName).toBe('deportista');
  });

  it('rejects unconfigured clientId, invalid signature, empty payload, or unverified email', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    await expect(service.verifyIdToken('any.token')).rejects.toThrow(
      ServiceUnavailableException,
    );

    process.env.GOOGLE_CLIENT_ID = '123456-test.apps.googleusercontent.com';
    verifyIdTokenMock.mockRejectedValueOnce(new Error('Token expired'));
    await expect(service.verifyIdToken('expired.token')).rejects.toThrow(
      UnauthorizedException,
    );

    verifyIdTokenMock.mockResolvedValueOnce({
      getPayload: () => undefined,
    });
    await expect(service.verifyIdToken('empty.payload')).rejects.toThrow(
      UnauthorizedException,
    );

    verifyIdTokenMock.mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-789',
        email: 'unverified@gmail.com',
        email_verified: false,
      }),
    });
    await expect(service.verifyIdToken('unverified.token')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
