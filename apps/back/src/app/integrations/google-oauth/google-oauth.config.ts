export interface GoogleOAuthConfig {
  clientId: string;
  enabled: boolean;
}

/**
 * Resuelve el Client ID de Google Identity Services OAuth 2.0 desde variables de entorno.
 */
export function resolveGoogleOAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): GoogleOAuthConfig {
  const clientId = (env.GOOGLE_CLIENT_ID ?? '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  return {
    clientId,
    enabled: clientId.length > 0,
  };
}
