export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  resendApiKey: string;
  devFallback: boolean;
}

const DEFAULT_SMTP_HOST = 'smtp.gmail.com';
const DEFAULT_SMTP_PORT = 587;

/**
 * Resuelve la configuración SMTP a partir de las variables de entorno.
 * Elimina espacios en SMTP_PASS porque las contraseñas de aplicación de Google
 * suelen copiarse en grupos de 4 caracteres separados por espacios.
 */
export function resolveSmtpConfig(
  env: NodeJS.ProcessEnv = process.env,
): SmtpConfig {
  const host = (env.SMTP_HOST ?? DEFAULT_SMTP_HOST).trim();
  const parsedPort = parseInt(env.SMTP_PORT ?? String(DEFAULT_SMTP_PORT), 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0
    ? parsedPort
    : DEFAULT_SMTP_PORT;
  const user = (env.SMTP_USER ?? '').trim();
  const pass = (env.SMTP_PASS ?? '').replace(/\s+/g, '');
  const configuredFrom = (env.SMTP_FROM ?? '').trim();
  const from = configuredFrom || (user ? `CanchApp <${user}>` : 'CanchApp <no-reply@canchapp.local>');
  const resendApiKey = (env.RESEND_API_KEY ?? '').trim();
  const devFallback =
    env.NODE_ENV !== 'production' &&
    (env.SMTP_DEV_FALLBACK ?? '').trim().toLowerCase() === 'true';

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
    resendApiKey,
    devFallback,
  };
}

export function isSmtpConfigured(config: SmtpConfig): boolean {
  return Boolean((config.host && config.user && config.pass) || config.resendApiKey);
}
