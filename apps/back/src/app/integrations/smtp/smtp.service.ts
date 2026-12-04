import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { isSmtpConfigured, resolveSmtpConfig, SmtpConfig } from './smtp.config';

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
  ): Promise<void> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      throw new ServiceUnavailableException(
        'El servicio SMTP no está configurado. Define SMTP_USER y SMTP_PASS en apps/back/.env y reinicia el backend.',
      );
    }

    const transporter = this.createTransporter(config);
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

    try {
      await transporter.sendMail({
        from: config.from,
        to,
        subject,
        text,
        html,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error enviando código OTP por SMTP a ${to}: ${detail}`);
      throw new ServiceUnavailableException(
        'No se pudo enviar el código de verificación por SMTP. Verifica SMTP_USER y SMTP_PASS (contraseña de aplicación de Google).',
      );
    }
  }

  async sendWelcomeEmail(
    to: string,
    fullName: string,
    provider: 'email' | 'google',
  ): Promise<boolean> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      this.logger.warn(
        `SMTP no configurado; se omitió el correo de bienvenida para ${to}.`,
      );
      return false;
    }

    const transporter = this.createTransporter(config);
    const channelLabel =
      provider === 'google'
        ? 'Google (OAuth 2.0 / verificación por correo)'
        : 'correo electrónico y contraseña';
    const subject = '¡Bienvenido a CanchApp!';
    const text = [
      `Hola ${fullName},`,
      '',
      `Tu cuenta en CanchApp fue registrada exitosamente mediante ${channelLabel}.`,
      'Ya puedes explorar sedes, reservar canchas, unirte a partidos abiertos y participar en torneos.',
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
        <h2 style="color:#a3e635; margin:0 0 12px;">¡Bienvenido a CanchApp, ${fullName}!</h2>
        <p style="margin:0 0 12px; color:#cbd5e1;">
          Tu registro mediante <strong>${channelLabel}</strong> se completó correctamente.
        </p>
        <p style="margin:0; font-size:13px; color:#94a3b8;">
          Reserva. Juega. Repite.
        </p>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: config.from,
        to,
        subject,
        text,
        html,
      });
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`No se pudo enviar bienvenida a ${to}: ${detail}`);
      return false;
    }
  }

  async sendLoginAlertEmail(
    to: string,
    fullName: string,
    method: 'email' | 'google',
  ): Promise<boolean> {
    const config = resolveSmtpConfig();
    if (!isSmtpConfigured(config)) {
      this.logger.warn(
        `SMTP no configurado; se omitió el aviso de inicio de sesión para ${to}.`,
      );
      return false;
    }

    const transporter = this.createTransporter(config);
    const channelLabel =
      method === 'google'
        ? 'Google (OAuth 2.0 / código SMTP)'
        : 'correo y contraseña';
    const timestamp = new Date().toISOString();
    const subject = 'Nuevo inicio de sesión en CanchApp';
    const text = [
      `Hola ${fullName},`,
      '',
      `Se registró un inicio de sesión en tu cuenta de CanchApp mediante ${channelLabel} (${timestamp}).`,
      'Si no fuiste tú, te recomendamos cambiar tu contraseña.',
    ].join('\n');
    const html = `
      <div style="font-family: Arial, sans-serif; background:#0b0f17; color:#f8fafc; padding:24px; border-radius:12px;">
        <h2 style="color:#a3e635; margin:0 0 12px;">Aviso de inicio de sesión — CanchApp</h2>
        <p style="margin:0 0 10px; color:#cbd5e1;">
          Hola <strong>${fullName}</strong>, registramos un acceso a tu cuenta mediante <strong>${channelLabel}</strong>.
        </p>
        <p style="margin:0; font-size:12px; color:#94a3b8;">Fecha UTC: ${timestamp}</p>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: config.from,
        to,
        subject,
        text,
        html,
      });
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`No se pudo enviar aviso de login a ${to}: ${detail}`);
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
