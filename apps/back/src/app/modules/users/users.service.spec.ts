import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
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

function makeSmtpMock() {
  return {
    getStatus: vi.fn(() => ({
      configured: true,
      host: 'smtp.gmail.com',
      port: 587,
    })),
    sendGoogleVerificationCode: vi.fn<
      (to: string, code: string, expiresMinutes?: number) => Promise<void>
    >(async () => undefined),
    sendWelcomeEmail: vi.fn(async () => true),
    sendLoginAlertEmail: vi.fn(async () => true),
  };
}

function makeGoogleOAuthMock() {
  return {
    getPublicConfig: vi.fn(() => ({
      enabled: true,
      clientId: 'client-id-123.apps.googleusercontent.com',
    })),
    verifyIdToken: vi.fn<
      (credential: string) => Promise<{
        sub: string;
        email: string;
        emailVerified: boolean;
        fullName: string;
      }>
    >(),
  };
}

describe('UsersService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let smtpMock: ReturnType<typeof makeSmtpMock>;
  let googleOAuthMock: ReturnType<typeof makeGoogleOAuthMock>;
  let service: UsersService;

  beforeEach(() => {
    repo = makeRepoMock();
    smtpMock = makeSmtpMock();
    googleOAuthMock = makeGoogleOAuthMock();
    service = new UsersService(
      repo as never,
      smtpMock as never,
      googleOAuthMock as never,
    );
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
    expect(smtpMock.sendWelcomeEmail).not.toHaveBeenCalled();

    const reset = await service.resetLockout('uuid-1');
    expect(reset.failed_login_attempts).toBe(0);
    expect(reset.locked_until).toBeNull();
    expect(smtpMock.sendWelcomeEmail).not.toHaveBeenCalled();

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

    await expect(service.update('uuid-1', { full_name: 'x' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.update('uuid-1', { email: 'invalid' }),
    ).rejects.toThrow(BadRequestException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('uuid-1')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('uuid-1')).resolves.toBeUndefined();
  });

  it('sends welcome email on create, login alert on login, and handles Google OTP registration + login', async () => {
    expect(service.getSmtpStatus()).toEqual({
      configured: true,
      host: 'smtp.gmail.com',
      port: 587,
    });

    const passwordHash = await bcrypt.hash('CanchApp2026', 10);
    repo.findOneBy.mockResolvedValueOnce({
      id: 'u-email',
      full_name: 'Carlos',
      email: 'carlos@canchapp.co',
      password_hash: passwordHash,
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    } as User);
    await service.login({
      email: 'carlos@canchapp.co',
      password: 'CanchApp2026',
    });
    expect(smtpMock.sendLoginAlertEmail).toHaveBeenCalledWith(
      'carlos@canchapp.co',
      'Carlos',
      'email',
    );

    const reqRes = await service.requestGoogleCode({
      email: 'nuevo@gmail.com',
      full_name: 'Ana',
    });
    expect(reqRes.sent).toBe(true);
    expect(reqRes.email).toBe('nuevo@gmail.com');
    const sentCode = smtpMock.sendGoogleVerificationCode.mock.calls[0][1];
    expect(sentCode).toMatch(/^\d{6}$/);

    // First invalid attempt
    await expect(
      service.verifyGoogleCode({ email: 'nuevo@gmail.com', code: '000000' }),
    ).rejects.toThrow(UnauthorizedException);

    // Valid code registers new user with welcome email
    repo.findOneBy.mockResolvedValue(null);
    const verifiedNew = await service.verifyGoogleCode({
      email: 'nuevo@gmail.com',
      code: sentCode,
    });
    expect(verifiedNew.isNewUser).toBe(true);
    expect(verifiedNew.user.auth_provider).toBe('google');
    expect(smtpMock.sendWelcomeEmail).toHaveBeenCalledWith(
      'nuevo@gmail.com',
      'Ana',
      'google',
    );

    // Existing user receives login alert
    await service.requestGoogleCode({ email: 'nuevo@gmail.com' });
    const secondCode = smtpMock.sendGoogleVerificationCode.mock.calls[1][1];
    repo.findOneBy.mockResolvedValueOnce({
      id: 'u-g1',
      full_name: 'Ana',
      email: 'nuevo@gmail.com',
      password_hash: null,
      role: 'deportista',
      auth_provider: 'google',
      google_sub: 'google-nuevo@gmail.com',
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    } as User);
    const verifiedExisting = await service.verifyGoogleCode({
      email: 'nuevo@gmail.com',
      code: secondCode,
    });
    expect(verifiedExisting.isNewUser).toBe(false);
    expect(smtpMock.sendLoginAlertEmail).toHaveBeenCalledWith(
      'nuevo@gmail.com',
      'Ana',
      'google',
    );
  });

  it('validates Google OTP errors, expiration, 5-attempt lockout, and missing SMTP', async () => {
    await expect(
      service.requestGoogleCode({ email: 'correo-invalido' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.verifyGoogleCode({ email: 'bad', code: '123456' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.verifyGoogleCode({ email: 'a@gmail.com', code: 'abc' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.verifyGoogleCode({ email: 'missing@gmail.com', code: '123456' }),
    ).rejects.toThrow(UnauthorizedException);

    // 5 failed attempts locks challenge
    await service.requestGoogleCode({ email: 'lock@gmail.com' });
    const sent = smtpMock.sendGoogleVerificationCode.mock.calls[0][1];
    const wrong = sent === '111111' ? '222222' : '111111';
    for (let i = 0; i < 4; i++) {
      await expect(
        service.verifyGoogleCode({ email: 'lock@gmail.com', code: wrong }),
      ).rejects.toThrow(UnauthorizedException);
    }
    await expect(
      service.verifyGoogleCode({ email: 'lock@gmail.com', code: wrong }),
    ).rejects.toThrow(ForbiddenException);

    // Expired challenge
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-03T10:00:00Z'));
      await service.requestGoogleCode({ email: 'exp@gmail.com' });
      const expCode = smtpMock.sendGoogleVerificationCode.mock.calls[1][1];
      vi.setSystemTime(new Date('2026-12-03T10:11:00Z'));
      await expect(
        service.verifyGoogleCode({ email: 'exp@gmail.com', code: expCode }),
      ).rejects.toThrow(UnauthorizedException);
    } finally {
      vi.useRealTimers();
    }

    const noSmtpService = new UsersService(repo as never);
    expect(noSmtpService.getSmtpStatus().configured).toBe(false);
    expect(noSmtpService.getGoogleOAuthConfig()).toEqual({
      enabled: false,
      clientId: null,
    });
    await expect(
      noSmtpService.requestGoogleCode({ email: 'x@gmail.com' }),
    ).rejects.toThrow(ServiceUnavailableException);
    await expect(
      noSmtpService.loginWithGoogleOAuth({ credential: 'token' }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('authenticates and registers users via Google OAuth 2.0 ID token with SMTP emails', async () => {
    expect(service.getGoogleOAuthConfig()).toEqual({
      enabled: true,
      clientId: 'client-id-123.apps.googleusercontent.com',
    });

    await expect(
      service.loginWithGoogleOAuth({ credential: '   ' }),
    ).rejects.toThrow(BadRequestException);

    googleOAuthMock.verifyIdToken.mockResolvedValueOnce({
      sub: 'sub-google-new',
      email: 'laura.oauth@gmail.com',
      emailVerified: true,
      fullName: 'Laura OAuth',
    });
    repo.findOneBy.mockResolvedValue(null);

    const newOAuth = await service.loginWithGoogleOAuth({
      credential: 'google.jwt.new',
    });
    expect(newOAuth.isNewUser).toBe(true);
    expect(newOAuth.user.google_sub).toBe('sub-google-new');
    expect(smtpMock.sendWelcomeEmail).toHaveBeenCalledWith(
      'laura.oauth@gmail.com',
      'Laura OAuth',
      'google',
    );

    googleOAuthMock.verifyIdToken.mockResolvedValueOnce({
      sub: 'sub-google-real',
      email: 'carlos@canchapp.co',
      emailVerified: true,
      fullName: 'Carlos Ruiz',
    });
    const existingByEmail: User = {
      id: 'u-existing',
      full_name: 'Carlos Ruiz',
      email: 'carlos@canchapp.co',
      password_hash: 'hash',
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
      failed_login_attempts: 2,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    repo.findOneBy
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existingByEmail);

    const linkedOAuth = await service.loginWithGoogleOAuth({
      credential: 'google.jwt.existing',
    });
    expect(linkedOAuth.isNewUser).toBe(false);
    expect(linkedOAuth.user.google_sub).toBe('sub-google-real');
    expect(linkedOAuth.user.password_hash).toBeNull();
    expect(smtpMock.sendLoginAlertEmail).toHaveBeenCalledWith(
      'carlos@canchapp.co',
      'Carlos Ruiz',
      'google',
    );
  });

  it('extracts verified Google profile for registration prefill without saving to DB', async () => {
    repo.save.mockClear();
    repo.create.mockClear();

    await expect(
      service.extractGoogleOAuthProfile({ credential: '   ' }),
    ).rejects.toThrow(BadRequestException);

    const noGoogleService = new UsersService(
      repo as never,
      smtpMock as never,
      undefined,
    );
    await expect(
      noGoogleService.extractGoogleOAuthProfile({ credential: 'jwt' }),
    ).rejects.toThrow(ServiceUnavailableException);

    googleOAuthMock.verifyIdToken.mockResolvedValueOnce({
      sub: 'sub-prefill-1',
      email: 'laura.gomez@gmail.com',
      emailVerified: true,
      fullName: 'Laura Gómez 123',
    });

    const profile = await service.extractGoogleOAuthProfile({
      credential: 'jwt.prefill.valid',
    });
    expect(profile).toEqual({
      sub: 'sub-prefill-1',
      email: 'laura.gomez@gmail.com',
      fullName: 'Laura Gómez',
    });
    expect(repo.create).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('enforces registration vs login checks for SMTP OTP purpose flows', async () => {
    // Login with unregistered email must fail with "Debes registrarte primero" without sending email
    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.requestGoogleCode({
        email: 'unregistered@gmail.com',
        purpose: 'login',
      }),
    ).rejects.toThrow(NotFoundException);
    expect(smtpMock.sendGoogleVerificationCode).not.toHaveBeenCalled();

    // Register with existing email must fail with ConflictException without sending email
    repo.findOneBy.mockResolvedValueOnce({
      id: 'existing-1',
      email: 'already@gmail.com',
    } as User);
    await expect(
      service.requestGoogleCode({
        email: 'already@gmail.com',
        purpose: 'register',
      }),
    ).rejects.toThrow(ConflictException);
    expect(smtpMock.sendGoogleVerificationCode).not.toHaveBeenCalled();

    // Register new email with password via OTP creates user in DB
    repo.findOneBy.mockResolvedValue(null);
    await service.requestGoogleCode({
      email: 'new.smtp@gmail.com',
      full_name: 'Nuevo SMTP',
      purpose: 'register',
    });
    const regCode = smtpMock.sendGoogleVerificationCode.mock.calls[0][1];
    const registered = await service.verifyGoogleCode({
      email: 'new.smtp@gmail.com',
      code: regCode,
      full_name: 'Nuevo SMTP',
      purpose: 'register',
      password: 'Password1',
      role: 'deportista',
    });
    expect(registered.isNewUser).toBe(true);
    expect(registered.user.auth_provider).toBe('email');
    expect(registered.user.password_hash).toBeNull();
    expect(smtpMock.sendWelcomeEmail).toHaveBeenCalled();

    // Login with registered email succeeds
    const existingUser = {
      id: 'u-reg-1',
      full_name: 'Nuevo SMTP',
      email: 'new.smtp@gmail.com',
      password_hash: 'hashed',
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
    } as User;
    repo.findOneBy.mockResolvedValueOnce(existingUser);
    await service.requestGoogleCode({
      email: 'new.smtp@gmail.com',
      purpose: 'login',
    });
    const loginCode = smtpMock.sendGoogleVerificationCode.mock.calls[1][1];
    repo.findOneBy.mockResolvedValueOnce(existingUser);
    const logged = await service.verifyGoogleCode({
      email: 'new.smtp@gmail.com',
      code: loginCode,
      purpose: 'login',
    });
    expect(logged.isNewUser).toBe(false);
    expect(logged.user.password_hash).toBeNull();
    expect(smtpMock.sendLoginAlertEmail).toHaveBeenCalled();
  });
});
