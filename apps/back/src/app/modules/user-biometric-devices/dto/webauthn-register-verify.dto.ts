import type { RegistrationResponseJSON } from '@simplewebauthn/server';

export class WebAuthnRegisterVerifyDto {
  email!: string;
  device_name?: string;
  response!: RegistrationResponseJSON;
}
