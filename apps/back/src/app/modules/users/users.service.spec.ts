import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<User>) => data as User),
    save: vi.fn(async (data: User) => ({ ...data, id: data.id || 'uuid-1' })),
    merge: vi.fn((target: User, patch: Partial<User>) => ({
      ...target,
      ...patch,
    })),
    delete: vi.fn(),
  };
}

describe('UsersService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: UsersService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new UsersService(repo as never);
  });

  it('lists all users or filters by role and email', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll();
    await service.findAll({ role: 'admin', email: 'ADMIN@canchapp.co' });
    expect(repo.find).toHaveBeenCalledTimes(2);
  });

  it('authenticates valid credentials, handles invalid attempts and lockouts (CA-02.5)', async () => {
    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.login({ email: 'noexiste@canchapp.co', password: '123' }),
    ).rejects.toThrow(UnauthorizedException);

    const passwordHash = await bcrypt.hash('CanchApp2026', 10);
    const activeUser: User = {
      id: 'uuid-login',
      full_name: 'Carlos Ruiz',
      email: 'carlos@canchapp.co',
      password_hash: passwordHash,
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
      failed_login_attempts: 1,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    repo.findOneBy.mockResolvedValueOnce(activeUser);
    const loggedIn = await service.login({
      email: 'CARLOS@canchapp.co',
      password: 'CanchApp2026',
    });
    expect(loggedIn.password_hash).toBeNull();
    expect(activeUser.failed_login_attempts).toBe(0);

    activeUser.failed_login_attempts = 4;
    repo.findOneBy.mockResolvedValue(activeUser);
    await expect(
      service.login({ email: 'carlos@canchapp.co', password: 'wrong' }),
    ).rejects.toThrow(ForbiddenException);

    activeUser.locked_until = new Date(Date.now() + 60_000);
    await expect(
      service.login({ email: 'carlos@canchapp.co', password: 'CanchApp2026' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when user does not exist', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates full_name length, email format and duplicate email on create', async () => {
    await expect(
      service.create({ full_name: 'ab', email: 'a@b.com' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({ full_name: 'Carlos Ruiz', email: 'bad-email' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'existing' });
    await expect(
      service.create({ full_name: 'Carlos Ruiz', email: 'a@b.com' }),
    ).rejects.toThrow(ConflictException);
  });

  it('detects duplicate google_sub and hashes password on create', async () => {
    repo.findOneBy
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'google-dup' });
    await expect(
      service.create({
        full_name: 'Ana Gomez',
        email: 'ana@canchapp.co',
        auth_provider: 'google',
        google_sub: 'sub-1',
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValue(null);
    const created = await service.create({
      full_name: 'Ana Gomez',
      email: 'ANA@canchapp.co',
      password: 'SecretPassword123',
    });
    expect(created.email).toBe('ana@canchapp.co');
    expect(created.password_hash).toBeTruthy();
    expect(created.password_hash).not.toBe('SecretPassword123');
  });

  it('updates user and handles lockout after 5 failed attempts', async () => {
    const baseUser: User = {
      id: 'uuid-1',
      full_name: 'Laura Perez',
      email: 'laura@canchapp.co',
      password_hash: null,
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
      failed_login_attempts: 4,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    repo.findOneBy.mockResolvedValue(baseUser);
    const locked = await service.recordFailedLogin('uuid-1');
    expect(locked.failed_login_attempts).toBe(5);
    expect(locked.locked_until).toBeInstanceOf(Date);

    const reset = await service.resetLockout('uuid-1');
    expect(reset.failed_login_attempts).toBe(0);
    expect(reset.locked_until).toBeNull();

    await service.update('uuid-1', {
      full_name: 'Laura Updated',
      role: 'admin',
      password: 'NewPassword1',
    });
    expect(repo.save).toHaveBeenCalled();
  });

  it('throws on invalid update email/name and deletes existing user', async () => {
    const baseUser = {
      id: 'uuid-1',
      full_name: 'Laura Perez',
      email: 'laura@canchapp.co',
    } as User;
    repo.findOneBy.mockResolvedValue(baseUser);

    await expect(
      service.update('uuid-1', { full_name: 'x' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.update('uuid-1', { email: 'invalid' }),
    ).rejects.toThrow(BadRequestException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('uuid-1')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('uuid-1')).resolves.toBeUndefined();
  });
});
