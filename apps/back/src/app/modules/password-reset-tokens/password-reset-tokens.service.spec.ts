import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { PasswordResetTokensService } from './password-reset-tokens.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn(
      (data: Partial<PasswordResetToken>) => data as PasswordResetToken,
    ),
    save: vi.fn(async (data: PasswordResetToken) => ({
      ...data,
      id: data.id || 'tok-1',
    })),
    merge: vi.fn((t: PasswordResetToken, p: Partial<PasswordResetToken>) => ({
      ...t,
      ...p,
    })),
    delete: vi.fn(),
  };
}

describe('PasswordResetTokensService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: PasswordResetTokensService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new PasswordResetTokensService(repo as never);
  });

  it('lists and creates reset tokens with 30m default TTL', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll();
    await service.findAll('u1');
    expect(repo.find).toHaveBeenCalledTimes(2);

    await expect(
      service.create({ user_id: 'u1', token_hash: '' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup' });
    await expect(
      service.create({ user_id: 'u1', token_hash: 'hash-1' }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValueOnce(null);
    const created = await service.create({
      user_id: 'u1',
      token_hash: 'hash-1',
    });
    expect(created.expires_at.getTime()).toBeGreaterThan(Date.now());
  });

  it('consumes valid token and rejects expired or already used tokens', async () => {
    const validToken: PasswordResetToken = {
      id: 'tok-1',
      user_id: 'u1',
      token_hash: 'h1',
      expires_at: new Date(Date.now() + 60_000),
      used_at: null,
      created_at: new Date(),
    };
    repo.findOneBy.mockResolvedValue(validToken);
    const consumed = await service.consume('tok-1');
    expect(consumed.used_at).toBeInstanceOf(Date);

    await expect(service.consume('tok-1')).rejects.toThrow(BadRequestException);

    const expiredToken: PasswordResetToken = {
      ...validToken,
      used_at: null,
      expires_at: new Date(Date.now() - 10_000),
    };
    repo.findOneBy.mockResolvedValueOnce(expiredToken);
    await expect(service.consume('tok-1')).rejects.toThrow(BadRequestException);
  });

  it('updates and deletes tokens', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'tok-1' } as PasswordResetToken);
    await expect(
      service.update('tok-1', { used_at: new Date().toISOString() }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('tok-1')).resolves.toBeUndefined();
  });

  it('requests reset link, validates raw token, and resets password with confirmation email', async () => {
    const userRepo = {
      findOneBy: vi.fn(),
      save: vi.fn(async (u: unknown) => u),
    };
    const smtpMock = {
      sendPasswordResetLink: vi.fn<
        (
          to: string,
          fullName: string,
          resetUrl: string,
          expiresMinutes?: number,
        ) => Promise<boolean>
      >(async () => true),
      sendPasswordResetConfirmationEmail: vi.fn<
        (to: string, fullName: string) => Promise<boolean>
      >(async () => true),
    };
    const svc = new PasswordResetTokensService(
      repo as never,
      userRepo as never,
      smtpMock as never,
    );

    userRepo.findOneBy.mockResolvedValueOnce(null);
    const missingRes = await svc.requestResetLink({
      email: 'unknown@canchapp.com',
    });
    expect(missingRes.sent).toBe(true);
    expect(smtpMock.sendPasswordResetLink).not.toHaveBeenCalled();

    userRepo.findOneBy.mockResolvedValueOnce({
      id: 'u-1',
      email: 'player@canchapp.com',
      full_name: 'Jugador Uno',
    });
    await svc.requestResetLink({
      email: 'player@canchapp.com',
      redirectBaseUrl: 'http://localhost:4200/',
    });
    expect(smtpMock.sendPasswordResetLink).toHaveBeenCalledTimes(1);
    const [, , sentUrl] = smtpMock.sendPasswordResetLink.mock.calls[0];
    expect(sentUrl).toContain('http://localhost:4200/auth/recuperar?token=');
    const rawToken = decodeURIComponent(sentUrl.split('token=')[1]);

    const savedToken = repo.save.mock.calls[0][0] as PasswordResetToken;
    repo.findOneBy.mockResolvedValueOnce(savedToken);
    const validation = await svc.validateRawToken(rawToken);
    expect(validation).toEqual({ valid: true });

    repo.findOneBy.mockResolvedValueOnce(savedToken);
    userRepo.findOneBy.mockResolvedValueOnce({
      id: 'u-1',
      email: 'player@canchapp.com',
      full_name: 'Jugador Uno',
      password_hash: 'old',
      failed_login_attempts: 2,
      locked_until: new Date(),
    });
    const resetRes = await svc.resetPasswordWithToken({
      token: rawToken,
      newPassword: 'NewPass2026',
    });
    expect(resetRes.ok).toBe(true);
    expect(smtpMock.sendPasswordResetConfirmationEmail).toHaveBeenCalledWith(
      'player@canchapp.com',
      'Jugador Uno',
    );

    // Validation and error branches for requestResetLink, validateRawToken, resetPasswordWithToken
    await expect(
      svc.requestResetLink({ email: 'invalid-email' }),
    ).rejects.toThrow(BadRequestException);

    await expect(service.requestResetLink({ email: 'a@b.co' })).resolves.toEqual(
      {
        sent: true,
        message: 'Te enviamos un enlace para restablecer tu contraseña',
      },
    );

    // Env fallback URL
    userRepo.findOneBy.mockResolvedValueOnce({
      id: 'u-1',
      email: 'player@canchapp.com',
      full_name: 'Jugador Uno',
    });
    await svc.requestResetLink({ email: 'player@canchapp.com' });

    expect(await svc.validateRawToken('')).toEqual({
      valid: false,
      reason: 'missing',
    });
    repo.findOneBy.mockResolvedValueOnce(null);
    expect(await svc.validateRawToken('unknown')).toEqual({
      valid: false,
      reason: 'invalid',
    });
    repo.findOneBy.mockResolvedValueOnce({
      ...savedToken,
      used_at: new Date(),
    });
    expect(await svc.validateRawToken(rawToken)).toEqual({
      valid: false,
      reason: 'used',
    });
    repo.findOneBy.mockResolvedValueOnce({
      ...savedToken,
      used_at: null,
      expires_at: new Date(Date.now() - 10_000),
    });
    expect(await svc.validateRawToken(rawToken)).toEqual({
      valid: false,
      reason: 'expired',
    });

    await expect(
      svc.resetPasswordWithToken({ token: '', newPassword: 'NewPass2026' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      svc.resetPasswordWithToken({ token: rawToken, newPassword: 'weak' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      svc.resetPasswordWithToken({
        token: 'missing',
        newPassword: 'NewPass2026',
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({
      ...savedToken,
      used_at: new Date(),
    });
    await expect(
      svc.resetPasswordWithToken({
        token: rawToken,
        newPassword: 'NewPass2026',
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({
      ...savedToken,
      used_at: null,
      expires_at: new Date(Date.now() - 10_000),
    });
    await expect(
      svc.resetPasswordWithToken({
        token: rawToken,
        newPassword: 'NewPass2026',
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({
      ...savedToken,
      used_at: null,
      expires_at: new Date(Date.now() + 60_000),
    });
    userRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      svc.resetPasswordWithToken({
        token: rawToken,
        newPassword: 'NewPass2026',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
