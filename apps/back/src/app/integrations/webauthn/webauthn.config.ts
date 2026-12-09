export interface WebAuthnConfig {
  rpName: string;
  rpID: string;
  expectedOrigins: string[];
}

const DEFAULT_RP_NAME = 'CanchApp';
const DEFAULT_RP_ID = 'localhost';
const DEFAULT_ORIGINS = ['http://localhost:4200', 'http://127.0.0.1:4200'];

/**
 * Resuelve la configuración RP ID y orígenes esperados para WebAuthn / Passkeys.
 */
export function resolveWebAuthnConfig(
  env: NodeJS.ProcessEnv = process.env,
): WebAuthnConfig {
  const rpName =
    (env.WEBAUTHN_RP_NAME ?? DEFAULT_RP_NAME).trim() || DEFAULT_RP_NAME;
  const rpID = (env.WEBAUTHN_RP_ID ?? DEFAULT_RP_ID).trim() || DEFAULT_RP_ID;
  const parsedOrigins = (env.WEBAUTHN_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return {
    rpName,
    rpID,
    expectedOrigins: parsedOrigins.length > 0 ? parsedOrigins : DEFAULT_ORIGINS,
  };
}
