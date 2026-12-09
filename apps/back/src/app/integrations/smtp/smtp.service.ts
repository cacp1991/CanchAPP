import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import {
  isSmtpConfigured,
  parseSenderAddress,
  resolveSmtpConfig,
  SmtpConfig,
} from './smtp.config';

export interface SmtpStatusSnapshot {
  configured: boolean;
  host: string;
  port: number;
}

export interface SmtpConnectionVerification {
  ok: boolean;
  host: string;
  port: number;
  message: string;
}

export interface OtpDeliveryResult {
  deliveredVia: 'brevo' | 'resend' | 'smtp' | 'dev_fallback';
  devCode?: string;
}

@Injectable()
export class SmtpService {
  private readonly logger = new Logger(SmtpService.name);

  getStatus(): SmtpStatusSnapshot {
    const config = resolveSmtpConfig();
    return {
      configured: isSmtpConfigured(config),
      host: config.host,
      port: config.port,
    };
  }

  private createTransporter(config: SmtpConfig): Transporter {
    return nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }

  async sendGoogleVerificationCode(
    to: string,
    code: string,
    expiresMinutes = 10,
  ): Promise<OtpDeliveryResult> {
    const subject = `Tu código de acceso a CanchApp: ${code}`;
    const text = [
      'Hola,',
      '',
      `Usa el siguiente código de 6 dígitos para verificar tu acceso con Google en CanchApp: ${code}`,
      `Este código vence en ${expiresMinutes} minutos.`,
      '',
      'Si no solicitaste este acceso, puedes ignorar este mensaje.',
    ].join('\n');

    const html = `
      <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
        <h2 style="color:#a3e635; margin:0 0 12px;">Verificación de acceso — CanchApp</h2>
        <p style="margin:0 0 16px; color:#cbd5e1;">
          Ingresa este código de 6 dígitos para continuar con tu cuenta de Google:
        </p>
        <div style="font-size:32px; font-weight:700; letter-spacing:8px; color:#0b0f17; background:#a3e635; display:inline-block; padding:12px 20px; border-radius:10px; margin-bottom:16px;">
          ${code}
        </div>
        <p style="margin:0; font-size:13px; color:#94a3b8;">
          El código expira en ${expiresMinutes} minutos y solo puede utilizarse una vez.
        </p>
      </div>
    `;

    return this.deliverOtpEmail({
      to,
      code,
      subject,
      text,
      html,
      context: 'código OTP',
      unconfiguredMessage:
        'El servicio SMTP no está configurado. Define SMTP_USER y SMTP_PASS en apps/back/.env y reinicia el backend.',
      failureMessage:
        'No se pudo enviar el código de verificación por SMTP. Verifica SMTP_USER y SMTP_PASS (contraseña de aplicación de Google).',
    });
  }

  async sendWelcomeEmail(
    to: string,
    fullName: string,
    provider: 'email' | 'google',
  ): Promise<boolean> {
    const channelLabel =
      provider === 'google'
        ? 'Google (OAuth 2.0 / verificación por correo)'
        : 'correo electrónico y contraseña';
    return this.sendOptionalEmail({
      to,
      context: 'bienvenida',
      unconfiguredContext: 'el correo de bienvenida',
      subject: '¡Bienvenido a CanchApp!',
      text: [
        `Hola ${fullName},`,
        '',
        `Tu cuenta en CanchApp fue registrada exitosamente mediante ${channelLabel}.`,
        'Ya puedes explorar sedes, reservar canchas, unirte a partidos abiertos y participar en torneos.',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
          <h2 style="color:#a3e635; margin:0 0 12px;">¡Bienvenido a CanchApp, ${fullName}!</h2>
          <p style="margin:0 0 12px; color:#cbd5e1;">
            Tu registro mediante <strong>${channelLabel}</strong> se completó correctamente.
          </p>
          <p style="margin:0; font-size:13px; color:#94a3b8;">
            Reserva. Juega. Repite.
          </p>
        </div>
      `,
    });
  }

  async sendLoginAlertEmail(
    to: string,
    fullName: string,
    method: 'email' | 'google',
  ): Promise<boolean> {
    const channelLabel =
      method === 'google'
        ? 'Google (OAuth 2.0 / código SMTP)'
        : 'correo y contraseña';
    const timestamp = new Date().toISOString();
    return this.sendOptionalEmail({
      to,
      context: 'aviso de login',
      unconfiguredContext: 'el aviso de inicio de sesión',
      subject: 'Nuevo inicio de sesión en CanchApp',
      text: [
        `Hola ${fullName},`,
        '',
        `Se registró un inicio de sesión en tu cuenta de CanchApp mediante ${channelLabel} (${timestamp}).`,
        'Si no fuiste tú, te recomendamos cambiar tu contraseña.',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
          <h2 style="color:#a3e635; margin:0 0 12px;">Aviso de inicio de sesión — CanchApp</h2>
          <p style="margin:0 0 10px; color:#cbd5e1;">
            Hola <strong>${fullName}</strong>, registramos un acceso a tu cuenta mediante <strong>${channelLabel}</strong>.
          </p>
          <p style="margin:0; font-size:12px; color:#94a3b8;">Fecha UTC: ${timestamp}</p>
        </div>
      `,
    });
  }

  async sendBiometricActivationCode(
    to: string,
    fullName: string,
    deviceName: string,
    code: string,
    expiresMinutes = 10,
  ): Promise<OtpDeliveryResult> {
    const subject = `Confirma tu acceso biométrico en CanchApp: ${code}`;
    const text = [
      `Hola ${fullName},`,
      '',
      `Se solicitó activar el ingreso con huella/rostro desde "${deviceName}".`,
      `Código de confirmación: ${code} (expira en ${expiresMinutes} minutos).`,
      'Si no fuiste tú, ignora este correo y cambia tu contraseña.',
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
        <h2 style="color:#a3e635; margin:0 0 12px;">Activar acceso biométrico — CanchApp</h2>
        <p style="margin:0 0 12px; color:#cbd5e1;">
          Hola <strong>${fullName}</strong>, ingresa este código de 6 dígitos para activar tu huella o reconocimiento facial desde <strong>${deviceName}</strong>:
        </p>
        <div style="font-size:32px; font-weight:700; letter-spacing:8px; color:#0b0f17; background:#a3e635; display:inline-block; padding:12px 20px; border-radius:10px; margin-bottom:16px;">
          ${code}
        </div>
        <p style="margin:0; font-size:13px; color:#94a3b8;">
          El código expira en ${expiresMinutes} minutos. Si no realizaste esta solicitud, ignora este mensaje.
        </p>
      </div>
    `;

    return this.deliverOtpEmail({
      to,
      code,
      subject,
      text,
      html,
      context: 'código biométrico',
      unconfiguredMessage:
        'El servicio SMTP no está configurado para confirmar biometría. Define SMTP_USER y SMTP_PASS en apps/back/.env.',
      failureMessage:
        'No se pudo enviar el código de confirmación biométrica por SMTP.',
    });
  }

  private async deliverOtpEmail(payload: {
    to: string;
    code: string;
    subject: string;
    text: string;
    html: string;
    context: string;
    unconfiguredMessage: string;
    failureMessage: string;
  }): Promise<OtpDeliveryResult> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      if (config.devFallback) {
        return this.logAndReturnDevFallback(
          payload.to,
          payload.code,
          payload.context,
        );
      }
      throw new ServiceUnavailableException(payload.unconfiguredMessage);
    }

    try {
      const deliveredVia = await this.dispatchEmail(config, {
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return { deliveredVia };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Error enviando ${payload.context} a ${payload.to}: ${detail}`,
      );
      if (config.devFallback) {
        return this.logAndReturnDevFallback(
          payload.to,
          payload.code,
          payload.context,
        );
      }
      throw new ServiceUnavailableException(payload.failureMessage);
    }
  }

  private async dispatchEmail(
    config: SmtpConfig,
    payload: { to: string; subject: string; text: string; html: string },
  ): Promise<'brevo' | 'resend' | 'smtp'> {
    if (config.brevoApiKey) {
      await this.sendViaBrevo(config, payload);
      return 'brevo';
    }
    if (config.resendApiKey) {
      await this.sendViaResend(config, payload);
      return 'resend';
    }
    const transporter = this.createTransporter(config);
    await transporter.sendMail({
      from: config.from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return 'smtp';
  }

  private logAndReturnDevFallback(
    to: string,
    code: string,
    context: string,
  ): OtpDeliveryResult {
    this.logger.warn(
      `[DEV OTP FALLBACK] (${context}) Correo: ${to} | Código: ${code}`,
    );
    return { deliveredVia: 'dev_fallback', devCode: code };
  }

  private async sendViaBrevo(
    config: SmtpConfig,
    payload: { to: string; subject: string; text: string; html: string },
  ): Promise<void> {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': config.brevoApiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: parseSenderAddress(config.from, config.user),
        to: [{ email: payload.to }],
        subject: payload.subject,
        textContent: payload.text,
        htmlContent: payload.html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Brevo HTTP ${res.status} ${body}`.trim());
    }
  }

  private async sendViaResend(
    config: SmtpConfig,
    payload: { to: string; subject: string; text: string; html: string },
  ): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.from,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${body}`.trim());
    }
  }

  async sendBiometricLoginAlert(
    to: string,
    fullName: string,
    deviceName: string,
  ): Promise<boolean> {
    const timestamp = new Date().toISOString();
    return this.sendOptionalEmail({
      to,
      context: 'aviso de ingreso biométrico',
      subject: 'Nuevo ingreso con biometría en CanchApp',
      text: [
        `Hola ${fullName},`,
        '',
        `Ingresaste con huella o reconocimiento facial desde "${deviceName}" (${timestamp}).`,
        'Si no fuiste tú, revoca el dispositivo e ingresa usando tu código por correo.',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
          <h2 style="color:#a3e635; margin:0 0 12px;">Nuevo ingreso biométrico — CanchApp</h2>
          <p style="margin:0 0 10px; color:#cbd5e1;">
            Hola <strong>${fullName}</strong>, registramos un acceso con huella/rostro desde <strong>${deviceName}</strong>.
          </p>
          <p style="margin:0; font-size:12px; color:#94a3b8;">Fecha UTC: ${timestamp}</p>
        </div>
      `,
    });
  }

  async sendBiometricLockoutAlert(
    to: string,
    fullName: string,
    deviceName: string,
  ): Promise<boolean> {
    const timestamp = new Date().toISOString();
    return this.sendOptionalEmail({
      to,
      context: 'alerta de bloqueo biométrico',
      subject: 'Alerta de seguridad: acceso biométrico bloqueado en CanchApp',
      text: [
        `Hola ${fullName},`,
        '',
        `Bloqueamos temporalmente el acceso biométrico en "${deviceName}" tras 3 intentos fallidos (${timestamp}).`,
        'Puedes ingresar mediante código de verificación por correo o Google OAuth.',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
          <h2 style="color:#ef4444; margin:0 0 12px;">Acceso biométrico bloqueado — CanchApp</h2>
          <p style="margin:0 0 10px; color:#cbd5e1;">
            Hola <strong>${fullName}</strong>, deshabilitamos temporalmente tu dispositivo <strong>${deviceName}</strong> tras 3 intentos fallidos.
          </p>
          <p style="margin:0; font-size:12px; color:#94a3b8;">Fecha UTC: ${timestamp}. Ingresa con código por correo o Google para restablecerlo.</p>
        </div>
      `,
    });
  }

  async sendPasswordResetLink(
    to: string,
    fullName: string,
    resetUrl: string,
    expiresMinutes = 30,
  ): Promise<boolean> {
    const config = resolveSmtpConfig();
    const subject = 'Restablece tu contraseña en CanchApp';
    const text = [
      `Hola ${fullName},`,
      '',
      'Recibimos una solicitud para restablecer tu contraseña en CanchApp.',
      `Abre el siguiente enlace para crear una nueva contraseña (vence en ${expiresMinutes} minutos):`,
      resetUrl,
      '',
      'Si no solicitaste este cambio, puedes ignorar este correo.',
    ].join('\n');

    const html = `
      <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
        <h2 style="color:#a3e635; margin:0 0 12px;">Recuperar contraseña — CanchApp</h2>
        <p style="margin:0 0 16px; color:#cbd5e1;">
          Hola <strong>${fullName}</strong>, recibimos una solicitud para restablecer tu contraseña.
          Haz clic en el siguiente botón para continuar con el Paso 2:
        </p>
        <div style="margin:0 0 18px;">
          <a href="${resetUrl}" style="display:inline-block; background:#a3e635; color:#0b0f17; font-weight:700; text-decoration:none; padding:12px 22px; border-radius:999px;">
            Restablecer contraseña
          </a>
        </div>
        <p style="margin:0 0 10px; font-size:13px; color:#94a3b8;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:
        </p>
        <p style="margin:0 0 14px; font-size:12px; word-break:break-all; color:#a3e635;">
          ${resetUrl}
        </p>
        <p style="margin:0; font-size:12px; color:#94a3b8;">
          Este enlace vence en ${expiresMinutes} minutos y solo puede usarse una vez.
        </p>
      </div>
    `;

    if (!isSmtpConfigured(config)) {
      if (config.devFallback) {
        this.logger.warn(
          `[DEV RECOVERY FALLBACK] Correo: ${to} | Enlace: ${resetUrl}`,
        );
        return true;
      }
      this.logger.warn(
        `SMTP no configurado; se omitió el enlace de recuperación para ${to}.`,
      );
      return false;
    }

    try {
      await this.dispatchEmail(config, { to, subject, text, html });
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `No se pudo enviar el enlace de recuperación a ${to}: ${detail}`,
      );
      return false;
    }
  }

  async sendPasswordResetConfirmationEmail(
    to: string,
    fullName: string,
  ): Promise<boolean> {
    const timestamp = new Date().toISOString();
    return this.sendOptionalEmail({
      to,
      context: 'confirmación de cambio de contraseña',
      unconfiguredContext: 'la confirmación de cambio de contraseña',
      subject: 'Tu contraseña de CanchApp fue actualizada con éxito',
      text: [
        `Hola ${fullName},`,
        '',
        'Te confirmamos que el cambio de tu contraseña en CanchApp fue un éxito.',
        `Fecha UTC: ${timestamp}`,
        '',
        'Si no realizaste este cambio, contacta de inmediato al soporte de CanchApp.',
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
          <h2 style="color:#a3e635; margin:0 0 12px;">Contraseña actualizada con éxito — CanchApp</h2>
          <p style="margin:0 0 12px; color:#cbd5e1;">
            Hola <strong>${fullName}</strong>, te confirmamos que tu contraseña de CanchApp fue cambiada correctamente.
          </p>
          <p style="margin:0 0 10px; font-size:13px; color:#94a3b8;">
            Ya puedes iniciar sesión con tu nueva contraseña.
          </p>
          <p style="margin:0; font-size:12px; color:#94a3b8;">
            Fecha UTC: ${timestamp}. Si no realizaste este cambio, contáctanos de inmediato.
          </p>
        </div>
      `,
    });
  }

  private async sendOptionalEmail(payload: {
    to: string;
    subject: string;
    text: string;
    html: string;
    context: string;
    unconfiguredContext?: string;
  }): Promise<boolean> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      this.logger.warn(
        `SMTP no configurado; se omitió ${payload.unconfiguredContext ?? payload.context} para ${payload.to}.`,
      );
      return false;
    }

    try {
      await this.dispatchEmail(config, {
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `No se pudo enviar ${payload.context} a ${payload.to}: ${detail}`,
      );
      return false;
    }
  }

  async verifyConnection(): Promise<SmtpConnectionVerification> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      return {
        ok: false,
        host: config.host,
        port: config.port,
        message: 'Falta definir SMTP_USER y/o SMTP_PASS en apps/back/.env.',
      };
    }

    const transporter = this.createTransporter(config);
    try {
      await transporter.verify();
      return {
        ok: true,
        host: config.host,
        port: config.port,
        message: 'Conexión SMTP verificada correctamente.',
      };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        host: config.host,
        port: config.port,
        message: `Error verificando conexión SMTP: ${detail}`,
      };
    }
  }
}
