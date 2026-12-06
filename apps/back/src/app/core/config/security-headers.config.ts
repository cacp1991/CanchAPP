export const COOP_HEADER = 'Cross-Origin-Opener-Policy';
export const COOP_OAUTH_POPUP_POLICY = 'same-origin-allow-popups';

export interface SecurityHeadersResponse {
  setHeader(name: string, value: string): void;
}

/**
 * Emite encabezados HTTP compatibles con flujos popup de Google Identity Services
 * (`ux_mode: 'popup'`), permitiendo la comunicación segura vía `window.postMessage`
 * sin deshabilitar CORS ni introducir COEP restrictivo.
 */
export function applySecurityHeaders(
  _req: unknown,
  res: SecurityHeadersResponse,
  next: () => void,
): void {
  res.setHeader(COOP_HEADER, COOP_OAUTH_POPUP_POLICY);
  next();
}

