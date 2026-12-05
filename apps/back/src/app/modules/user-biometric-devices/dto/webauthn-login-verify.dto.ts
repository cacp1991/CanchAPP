import type { AuthenticationResponseJSON } from '@simplewebauthn/server';

export class WebAuthnLoginVerifyDto {
  email!: string;
  response!: AuthenticationResponseJSON;
}
