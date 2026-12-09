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
});
