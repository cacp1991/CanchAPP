import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isSmtpConfigured, resolveSmtpConfig } from './smtp.config';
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
});
