import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isSmtpConfigured,
  parseSenderAddress,
  resolveSmtpConfig,
} from './smtp.config';
import { SmtpService } from './smtp.service';

const sendMailMock = vi.fn();
const verifyMock = vi.fn();

vi.mock('nodemailer', () => ({
  createTransport: vi.fn(() => ({
    sendMail: sendMailMock,
    verify: verifyMock,
  })),
}));

describe('SmtpService & smtp.config', () => {
  const envSnapshot = { ...process.env };
  let service: SmtpService;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SMTP_HOST = 'smtp.gmail.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'canchapp.test@gmail.com';
    process.env.SMTP_PASS = 'abcd efgh ijkl mnop';
    delete process.env.SMTP_FROM;
    delete process.env.SMTP_DEV_FALLBACK;
    delete process.env.BREVO_API_KEY;
    delete process.env.RESEND_API_KEY;
    service = new SmtpService();
  });

  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  it('resolves defaults, strips spaces from Gmail app password, and detects SSL port 465', () => {
    const cfg = resolveSmtpConfig({
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '587',
      SMTP_USER: 'user@gmail.com',
      SMTP_PASS: 'aaaa bbbb cccc dddd',
    });
    expect(cfg.pass).toBe('aaaabbbbccccdddd');
    expect(cfg.secure).toBe(false);
    expect(cfg.from).toBe('CanchApp <user@gmail.com>');
    expect(isSmtpConfigured(cfg)).toBe(true);

    const sslCfg = resolveSmtpConfig({
      SMTP_PORT: '465',
      SMTP_FROM: 'Soporte <soporte@canchapp.co>',
    });
    expect(sslCfg.secure).toBe(true);
    expect(sslCfg.from).toBe('Soporte <soporte@canchapp.co>');
    expect(isSmtpConfigured(sslCfg)).toBe(false);

    const fallbackPort = resolveSmtpConfig({ SMTP_PORT: 'invalid' });
    expect(fallbackPort.port).toBe(587);
  });

  it('returns status without exposing credentials and sends OTP code', async () => {
    expect(service.getStatus()).toEqual({
      configured: true,
      host: 'smtp.gmail.com',
      port: 587,
    });

    sendMailMock.mockResolvedValueOnce({ messageId: 'id-1' });
    await service.sendGoogleVerificationCode('player@gmail.com', '123456', 10);
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'player@gmail.com',
        subject: expect.stringContaining('123456'),
      }),
    );
  });

  it('throws ServiceUnavailableException when SMTP is unconfigured or transport fails', async () => {
    delete process.env.SMTP_PASS;
    expect(service.getStatus().configured).toBe(false);
    await expect(
      service.sendGoogleVerificationCode('player@gmail.com', '123456'),
    ).rejects.toThrow(ServiceUnavailableException);

    process.env.SMTP_PASS = 'secret';
    sendMailMock.mockRejectedValueOnce(new Error('Invalid login'));
    await expect(
      service.sendGoogleVerificationCode('player@gmail.com', '654321'),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('sends welcome and login alert emails non-blockingly and handles failures gracefully', async () => {
    sendMailMock.mockResolvedValue({ messageId: 'id-2' });
    await expect(
      service.sendWelcomeEmail('player@gmail.com', 'Ana', 'google'),
    ).resolves.toBe(true);
    await expect(
      service.sendLoginAlertEmail('player@gmail.com', 'Ana', 'email'),
    ).resolves.toBe(true);

    sendMailMock.mockRejectedValue(new Error('Timeout'));
    await expect(
      service.sendWelcomeEmail('player@gmail.com', 'Ana', 'email'),
    ).resolves.toBe(false);
    await expect(
      service.sendLoginAlertEmail('player@gmail.com', 'Ana', 'google'),
    ).resolves.toBe(false);

    delete process.env.SMTP_USER;
    await expect(
      service.sendWelcomeEmail('player@gmail.com', 'Ana', 'email'),
    ).resolves.toBe(false);
    await expect(
      service.sendLoginAlertEmail('player@gmail.com', 'Ana', 'email'),
    ).resolves.toBe(false);
  });

  it('verifies SMTP connection status', async () => {
    verifyMock.mockResolvedValueOnce(true);
    const okRes = await service.verifyConnection();
    expect(okRes.ok).toBe(true);

    verifyMock.mockRejectedValueOnce(new Error('535 Auth failed'));
    const errRes = await service.verifyConnection();
    expect(errRes.ok).toBe(false);
    expect(errRes.message).toContain('535 Auth failed');

    delete process.env.SMTP_PASS;
    const uncfgRes = await service.verifyConnection();
    expect(uncfgRes.ok).toBe(false);
  });

  it('sends biometric activation OTP, login alert, and lockout alert emails', async () => {
    sendMailMock.mockResolvedValue({ messageId: 'bio-msg-1' });
    await service.sendBiometricActivationCode(
      'player@gmail.com',
      'Ana',
      'Chrome en Windows',
      '654321',
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'player@gmail.com',
        subject: expect.stringContaining('654321'),
      }),
    );

    await expect(
      service.sendBiometricLoginAlert(
        'player@gmail.com',
        'Ana',
        'Chrome en Windows',
      ),
    ).resolves.toBe(true);
    await expect(
      service.sendBiometricLockoutAlert(
        'player@gmail.com',
        'Ana',
        'Chrome en Windows',
      ),
    ).resolves.toBe(true);

    sendMailMock.mockRejectedValueOnce(new Error('SMTP down'));
    await expect(
      service.sendBiometricActivationCode(
        'player@gmail.com',
        'Ana',
        'Chrome en Windows',
        '111111',
      ),
    ).rejects.toThrow(ServiceUnavailableException);

    delete process.env.SMTP_PASS;
    await expect(
      service.sendBiometricActivationCode(
        'player@gmail.com',
        'Ana',
        'Chrome en Windows',
        '222222',
      ),
    ).rejects.toThrow(ServiceUnavailableException);
    await expect(
      service.sendBiometricLockoutAlert(
        'player@gmail.com',
        'Ana',
        'Chrome en Windows',
      ),
    ).resolves.toBe(false);
  });

  it('supports HTTPS Resend delivery and non-production SMTP_DEV_FALLBACK', async () => {
    process.env.NODE_ENV = 'test';
    process.env.SMTP_DEV_FALLBACK = 'true';
    sendMailMock.mockRejectedValueOnce(new Error('Connection timeout'));

    const fallbackRes = await service.sendGoogleVerificationCode(
      'player@gmail.com',
      '987654',
      10,
    );
    expect(fallbackRes).toEqual({
      deliveredVia: 'dev_fallback',
      devCode: '987654',
    });

    process.env.NODE_ENV = 'production';
    sendMailMock.mockRejectedValueOnce(new Error('Connection timeout'));
    await expect(
      service.sendGoogleVerificationCode('player@gmail.com', '987654', 10),
    ).rejects.toThrow(ServiceUnavailableException);

    process.env.NODE_ENV = 'test';
    process.env.RESEND_API_KEY = 're_test_key';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    const resendRes = await service.sendBiometricActivationCode(
      'player@gmail.com',
      'Ana',
      'Windows Hello',
      '246810',
    );
    expect(resendRes).toEqual({ deliveredVia: 'resend' });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({ method: 'POST' }),
    );

    process.env.SMTP_DEV_FALLBACK = 'true';
    fetchSpy.mockResolvedValueOnce(new Response('rate limit', { status: 429 }));
    const resendFallback = await service.sendGoogleVerificationCode(
      'player@gmail.com',
      '135790',
    );
    expect(resendFallback).toEqual({
      deliveredVia: 'dev_fallback',
      devCode: '135790',
    });

    delete process.env.SMTP_DEV_FALLBACK;
    fetchSpy.mockResolvedValueOnce(new Response('bad key', { status: 401 }));
    await expect(
      service.sendGoogleVerificationCode('player@gmail.com', '135790'),
    ).rejects.toThrow(ServiceUnavailableException);

    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_PASS;
    process.env.SMTP_DEV_FALLBACK = 'true';
    const unconfiguredFallback = await service.sendGoogleVerificationCode(
      'player@gmail.com',
      '555666',
    );
    expect(unconfiguredFallback).toEqual({
      deliveredVia: 'dev_fallback',
      devCode: '555666',
    });

    // Brevo HTTPS (puerto 443) para OTP y correos de bienvenida
    expect(parseSenderAddress('CanchApp <soporte@canchapp.co>')).toEqual({
      name: 'CanchApp',
      email: 'soporte@canchapp.co',
    });
    expect(parseSenderAddress('plain@canchapp.co')).toEqual({
      name: 'CanchApp',
      email: 'plain@canchapp.co',
    });
    expect(parseSenderAddress('InvalidName', 'fallback@canchapp.co')).toEqual({
      name: 'CanchApp',
      email: 'fallback@canchapp.co',
    });

    process.env.BREVO_API_KEY = 'xkeysib-test';
    delete process.env.SMTP_DEV_FALLBACK;
    fetchSpy.mockResolvedValueOnce(
      new Response('{"messageId":"1"}', { status: 201 }),
    );
    const brevoOtp = await service.sendGoogleVerificationCode(
      'player@gmail.com',
      '444333',
    );
    expect(brevoOtp).toEqual({ deliveredVia: 'brevo' });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.brevo.com/v3/smtp/email',
      expect.objectContaining({ method: 'POST' }),
    );

    fetchSpy.mockResolvedValueOnce(
      new Response('{"messageId":"2"}', { status: 201 }),
    );
    await expect(
      service.sendWelcomeEmail('player@gmail.com', 'Ana', 'google'),
    ).resolves.toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response('unauthorized', { status: 401 }),
    );
    await expect(
      service.sendGoogleVerificationCode('player@gmail.com', '444333'),
    ).rejects.toThrow(ServiceUnavailableException);

    fetchSpy.mockRestore();
  });

  it('sends password reset link and confirmation emails across configured, fallback, and error states', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // Configured via Brevo
    process.env.BREVO_API_KEY = 'xkeysib-test';
    fetchSpy.mockResolvedValueOnce(
      new Response('{"messageId":"3"}', { status: 201 }),
    );
    await expect(
      service.sendPasswordResetLink(
        'player@gmail.com',
        'Ana',
        'http://localhost:4200/auth/recuperar?token=abc',
        30,
      ),
    ).resolves.toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response('{"messageId":"4"}', { status: 201 }),
    );
    await expect(
      service.sendPasswordResetConfirmationEmail('player@gmail.com', 'Ana'),
    ).resolves.toBe(true);

    // Error on dispatch
    fetchSpy.mockRejectedValueOnce(new Error('network error'));
    await expect(
      service.sendPasswordResetLink(
        'player@gmail.com',
        'Ana',
        'http://localhost:4200/auth/recuperar?token=abc',
      ),
    ).resolves.toBe(false);

    // Unconfigured without devFallback vs with devFallback
    delete process.env.BREVO_API_KEY;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_DEV_FALLBACK;
    await expect(
      service.sendPasswordResetLink(
        'player@gmail.com',
        'Ana',
        'http://localhost:4200/auth/recuperar?token=abc',
      ),
    ).resolves.toBe(false);

    process.env.SMTP_DEV_FALLBACK = 'true';
    await expect(
      service.sendPasswordResetLink(
        'player@gmail.com',
        'Ana',
        'http://localhost:4200/auth/recuperar?token=abc',
      ),
    ).resolves.toBe(true);

    fetchSpy.mockRestore();
  });
});
