import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from '../users/entities/user.entity';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';
import { UserBiometricDevicesService } from './user-biometric-devices.service';

function makeRepoMock() {
  return {
    find: vi.fn(async () => [] as UserBiometricDevice[]),
    findOneBy: vi.fn(),
    create: vi.fn(
      (data: Partial<UserBiometricDevice>) => data as UserBiometricDevice,
    ),
    save: vi.fn(async (data: UserBiometricDevice) => ({
      ...data,
      id: data.id || 'bio-1',
    })),
    merge: vi.fn((t: UserBiometricDevice, p: Partial<UserBiometricDevice>) => ({
      ...t,
      ...p,
    })),
    delete: vi.fn(),
  };
}

function makeUserRepoMock() {
  return {
    findOneBy: vi.fn(),
  };
}

function makeWebAuthnMock() {
  return {
    createRegistrationOptions: vi.fn(async () => ({
      challenge: 'reg-challenge-1',
    })),
    verifyRegistration: vi.fn(async () => ({
      credentialId: 'cred-webauthn-1',
      publicKeyBase64Url: 'AQID',
      counter: 1,
      transports: ['internal'],
    })),
    createAuthenticationOptions: vi.fn(async () => ({
      challenge: 'auth-challenge-1',
    })),
    verifyAuthentication: vi.fn(async () => ({
      verified: true,
      newCounter: 2,
    })),
  };
}

function makeSmtpMock() {
  return {
    sendBiometricActivationCode: vi.fn<
      (
        to: string,
        fullName: string,
        deviceName: string,
        code: string,
        expiresMinutes?: number,
      ) => Promise<void>
    >(async () => undefined),
    sendBiometricLoginAlert: vi.fn(async () => true),
    sendBiometricLockoutAlert: vi.fn(async () => true),
  };
}

describe('UserBiometricDevicesService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let userRepo: ReturnType<typeof makeUserRepoMock>;
  let webAuthnMock: ReturnType<typeof makeWebAuthnMock>;
  let smtpMock: ReturnType<typeof makeSmtpMock>;
  let service: UserBiometricDevicesService;

  beforeEach(() => {
    repo = makeRepoMock();
    userRepo = makeUserRepoMock();
    webAuthnMock = makeWebAuthnMock();
    smtpMock = makeSmtpMock();
    service = new UserBiometricDevicesService(
      repo as never,
      userRepo as never,
      webAuthnMock as never,
      smtpMock as never,
    );
  });

  it('finds all and filters by userId', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll();
    await service.findAll('user-1');
    expect(repo.find).toHaveBeenCalledTimes(2);
  });

  it('validates create and duplicate fingerprint', async () => {
    await expect(
      service.create({ user_id: 'u1', device_fingerprint: '', public_key: '' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup' });
    await expect(
      service.create({
        user_id: 'u1',
        device_fingerprint: 'fp-1',
        public_key: 'pk',
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValueOnce(null);
    const created = await service.create({
      user_id: 'u1',
      device_fingerprint: 'fp-1',
      public_key: 'pk',
    });
    expect(created.enabled).toBe(true);
  });

  it('disables device after 3 failed verifications and resets on success', async () => {
    const device: UserBiometricDevice = {
      id: 'bio-1',
      user_id: 'u1',
      device_fingerprint: 'fp-1',
      public_key: 'pk',
      pattern_hash: null,
      enabled: true,
      failed_attempts: 2,
      last_verified_at: null,
      created_at: new Date(),
    };
    repo.findOneBy.mockResolvedValue(device);

    const blocked = await service.verify('bio-1', false);
    expect(blocked.enabled).toBe(false);
    expect(blocked.failed_attempts).toBe(3);

    await expect(service.verify('bio-1', true)).rejects.toThrow(
      BadRequestException,
    );

    device.enabled = true;
    const passed = await service.verify('bio-1', true);
    expect(passed.failed_attempts).toBe(0);
    expect(passed.last_verified_at).toBeInstanceOf(Date);
  });

  it('updates and removes device', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'bio-1' } as UserBiometricDevice);
    await expect(
      service.update('bio-1', { enabled: false }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('bio-1')).resolves.toBeUndefined();
  });

  it('enrolls WebAuthn passkey, sends SMTP OTP, confirms activation, and authenticates with login alert', async () => {
    const user: User = {
      id: 'u-bio-1',
      full_name: 'Ana Biometria',
      email: 'ana@gmail.com',
      password_hash: null,
      role: 'deportista',
      auth_provider: 'google',
      google_sub: 'sub-1',
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    userRepo.findOneBy.mockResolvedValue(user);
    repo.find.mockResolvedValue([]);
    repo.findOneBy.mockResolvedValue(null);

    const regOpts = await service.generateWebAuthnRegistrationOptions(
      { email: 'ana@gmail.com' },
      'Mozilla/5.0 (Windows NT 10.0)',
    );
    expect(regOpts.options.challenge).toBe('reg-challenge-1');

    const regResponse = {
      id: 'cred-webauthn-1',
      rawId: 'cred-webauthn-1',
      type: 'public-key' as const,
      clientExtensionResults: {},
      response: { clientDataJSON: 'cdj', attestationObject: 'att' },
    };

    const pendingReg = await service.verifyWebAuthnRegistration({
      email: 'ana@gmail.com',
      response: regResponse,
    });
    expect(pendingReg.status).toBe('pending_email');
    expect(pendingReg.deviceName).toBe('Windows Hello');

    const otpCode = smtpMock.sendBiometricActivationCode.mock.calls[0][3];
    expect(otpCode).toMatch(/^\d{6}$/);

    const savedPending = repo.save.mock.calls[0][0] as UserBiometricDevice;
    savedPending.id = 'bio-webauthn-1';
    repo.findOneBy.mockResolvedValueOnce(savedPending);

    await expect(
      service.confirmBiometricActivation({
        email: 'ana@gmail.com',
        code: '000000',
      }),
    ).rejects.toThrow(UnauthorizedException);

    const confirmed = await service.confirmBiometricActivation({
      email: 'ana@gmail.com',
      code: otpCode,
    });
    expect(confirmed.activated).toBe(true);
    expect(savedPending.enabled).toBe(true);

    repo.find.mockResolvedValue([savedPending]);
    const loginOpts = await service.generateWebAuthnLoginOptions({
      email: 'ana@gmail.com',
    });
    expect(loginOpts.deviceCount).toBe(1);

    repo.findOneBy.mockResolvedValueOnce(savedPending);
    const loggedIn = await service.verifyWebAuthnLogin({
      email: 'ana@gmail.com',
      response: {
        id: 'cred-webauthn-1',
        rawId: 'cred-webauthn-1',
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: 'cdj',
          authenticatorData: 'ad',
          signature: 'sig',
        },
      },
    });
    expect(loggedIn.user.email).toBe('ana@gmail.com');
    expect(loggedIn.device.deviceName).toBe('Windows Hello');
    expect(smtpMock.sendBiometricLoginAlert).toHaveBeenCalledWith(
      'ana@gmail.com',
      'Ana Biometria',
      'Windows Hello',
    );
  });

  it('enforces 3 failed biometric attempts with HTTP 429 lockout, SMTP alert, and device revocation', async () => {
    const user = {
      id: 'u-bio-2',
      full_name: 'Carlos',
      email: 'carlos@gmail.com',
    } as User;
    const activeDevice: UserBiometricDevice = {
      id: 'bio-lock-1',
      user_id: 'u-bio-2',
      device_fingerprint: 'cred-lock-1',
      public_key: JSON.stringify({
        v: 1,
        publicKey: 'AQID',
        counter: 5,
        transports: ['internal'],
        deviceName: 'Touch ID en macOS',
        status: 'active',
      }),
      pattern_hash: null,
      enabled: true,
      failed_attempts: 2,
      last_verified_at: null,
      created_at: new Date(),
    };

    userRepo.findOneBy.mockResolvedValue(user);
    repo.find.mockResolvedValue([activeDevice]);
    await service.generateWebAuthnLoginOptions({ email: 'carlos@gmail.com' });

    webAuthnMock.verifyAuthentication.mockRejectedValueOnce(
      new Error('bad sig'),
    );
    repo.findOneBy.mockResolvedValueOnce(activeDevice);

    await expect(
      service.verifyWebAuthnLogin({
        email: 'carlos@gmail.com',
        response: {
          id: 'cred-lock-1',
          rawId: 'cred-lock-1',
          type: 'public-key',
          clientExtensionResults: {},
          response: {
            clientDataJSON: 'cdj',
            authenticatorData: 'ad',
            signature: 'sig',
          },
        },
      }),
    ).rejects.toThrow(HttpException);

    expect(activeDevice.enabled).toBe(false);
    expect(activeDevice.failed_attempts).toBe(3);
    expect(smtpMock.sendBiometricLockoutAlert).toHaveBeenCalledTimes(1);

    await expect(
      service.generateWebAuthnLoginOptions({ email: 'carlos@gmail.com' }),
    ).rejects.toThrow(HttpException);

    // Record failure endpoint helper + revoke
    activeDevice.enabled = true;
    activeDevice.failed_attempts = 2;
    const failRes = await service.recordWebAuthnLoginFailure({
      email: 'carlos@gmail.com',
    });
    expect(failRes.blocked).toBe(true);

    repo.findOneBy.mockResolvedValueOnce(activeDevice);
    const revoked = await service.revokeDevice('bio-lock-1');
    expect(revoked.enabled).toBe(false);
    expect(JSON.parse(revoked.public_key).status).toBe('revoked');
  });

  it('covers edge cases: pending email login, OTP expiration/lockout, replay counter, and device UA detection', async () => {
    const user = {
      id: 'u-edge',
      full_name: 'Edge User',
      email: 'edge@gmail.com',
    } as User;

    userRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.generateWebAuthnLoginOptions({ email: 'missing@gmail.com' }),
    ).rejects.toThrow(NotFoundException);

    userRepo.findOneBy.mockResolvedValue(user);
    repo.find.mockResolvedValueOnce([
      {
        id: 'bio-pending',
        user_id: 'u-edge',
        device_fingerprint: 'fp-pending',
        public_key: JSON.stringify({
          v: 1,
          publicKey: 'AQID',
          counter: 0,
          transports: ['internal'],
          deviceName: 'iOS',
          status: 'pending_email',
        }),
        enabled: false,
        failed_attempts: 0,
      } as UserBiometricDevice,
    ]);
    await expect(
      service.generateWebAuthnLoginOptions({ email: 'edge@gmail.com' }),
    ).rejects.toThrow(BadRequestException);

    repo.find.mockResolvedValueOnce([]);
    await expect(
      service.generateWebAuthnLoginOptions({ email: 'edge@gmail.com' }),
    ).rejects.toThrow(NotFoundException);

    await service.generateWebAuthnRegistrationOptions(
      { email: 'edge@gmail.com' },
      'iPhone',
    );
    repo.findOneBy.mockResolvedValue(null);
    await service.verifyWebAuthnRegistration({
      email: 'edge@gmail.com',
      response: {
        id: 'cred-ios',
        rawId: 'cred-ios',
        type: 'public-key',
        clientExtensionResults: {},
        response: { clientDataJSON: 'cdj', attestationObject: 'att' },
      },
    });
    for (let i = 0; i < 4; i++) {
      await expect(
        service.confirmBiometricActivation({
          email: 'edge@gmail.com',
          code: '000000',
        }),
      ).rejects.toThrow(UnauthorizedException);
    }
    await expect(
      service.confirmBiometricActivation({
        email: 'edge@gmail.com',
        code: '000000',
      }),
    ).rejects.toThrow(HttpException);

    // Replay counter detection
    const replayDev: UserBiometricDevice = {
      id: 'bio-replay',
      user_id: 'u-edge',
      device_fingerprint: 'cred-replay',
      public_key: JSON.stringify({
        v: 1,
        publicKey: 'AQID',
        counter: 10,
        transports: ['internal'],
        deviceName: 'Android',
        status: 'active',
      }),
      pattern_hash: null,
      enabled: true,
      failed_attempts: 0,
      last_verified_at: null,
      created_at: new Date(),
    };
    repo.find.mockResolvedValueOnce([replayDev]);
    await service.generateWebAuthnLoginOptions({ email: 'edge@gmail.com' });
    repo.findOneBy.mockResolvedValueOnce(replayDev);
    webAuthnMock.verifyAuthentication.mockResolvedValueOnce({
      verified: true,
      newCounter: 5,
    });
    await expect(
      service.verifyWebAuthnLogin({
        email: 'edge@gmail.com',
        response: {
          id: 'cred-replay',
          rawId: 'cred-replay',
          type: 'public-key',
          clientExtensionResults: {},
          response: {
            clientDataJSON: 'cdj',
            authenticatorData: 'ad',
            signature: 'sig',
          },
        },
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(replayDev.enabled).toBe(false);

    const bareService = new UserBiometricDevicesService(repo as never);
    await expect(
      bareService.generateWebAuthnLoginOptions({ email: 'edge@gmail.com' }),
    ).rejects.toThrow(HttpException);
  });

  it('registers 3x3 biometric pattern linked to user and authenticates with 3-attempt lockout', async () => {
    const user = {
      id: 'u-pat-1',
      full_name: 'Ana Patron',
      email: 'patron@gmail.com',
      password_hash: 'secret-hash',
      role: 'deportista',
    } as User;

    userRepo.findOneBy.mockResolvedValue(user);
    repo.findOneBy.mockResolvedValueOnce(null);

    await expect(
      service.registerBiometricPattern({
        user_id: 'u-pat-1',
        pattern: '1-2-3',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.registerBiometricPattern({
        user_id: 'u-pat-1',
        pattern: '1-2-2-4',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.registerBiometricPattern({ pattern: '1-2-3-6' }),
    ).rejects.toThrow(BadRequestException);

    userRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.registerBiometricPattern({
        user_id: 'missing-id',
        pattern: '1-2-3-6',
      }),
    ).rejects.toThrow(NotFoundException);

    userRepo.findOneBy.mockResolvedValue(user);
    const state: { device: UserBiometricDevice | null } = { device: null };
    repo.findOneBy.mockImplementation(async () => state.device);
    repo.save.mockImplementation(async (data: UserBiometricDevice) => {
      state.device = {
        ...data,
        id: data.id || 'pat-dev-1',
        created_at: new Date(),
      };
      return state.device;
    });

    const reg = await service.registerBiometricPattern({
      user_id: 'u-pat-1',
      pattern: '1-2-5-8',
    });
    expect(reg.enabled).toBe(true);
    expect(reg.dotsCount).toBe(4);
    expect(state.device?.pattern_hash).toBeTruthy();

    // Update existing pattern by email
    const updatedReg = await service.registerBiometricPattern({
      email: 'patron@gmail.com',
      pattern: '1-4-7-8-9',
    });
    expect(updatedReg.dotsCount).toBe(5);

    // Valid pattern login
    const okLogin = await service.verifyBiometricPatternLogin({
      email: 'patron@gmail.com',
      pattern: '14789',
    });
    expect(okLogin.user.email).toBe('patron@gmail.com');
    expect(okLogin.user.password_hash).toBeNull();
    expect(smtpMock.sendBiometricLoginAlert).toHaveBeenCalled();

    // Wrong attempts -> lockout on 3rd try with 429
    await expect(
      service.verifyBiometricPatternLogin({
        email: 'patron@gmail.com',
        pattern: '9-8-7-4',
      }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      service.verifyBiometricPatternLogin({
        email: 'patron@gmail.com',
        pattern: '9-8-7-4',
      }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      service.verifyBiometricPatternLogin({
        email: 'patron@gmail.com',
        pattern: '9-8-7-4',
      }),
    ).rejects.toThrow(HttpException);
    expect(state.device?.enabled).toBe(false);
    expect(smtpMock.sendBiometricLockoutAlert).toHaveBeenCalled();

    // Blocked on subsequent attempt
    await expect(
      service.verifyBiometricPatternLogin({
        email: 'patron@gmail.com',
        pattern: '1-4-7-8-9',
      }),
    ).rejects.toThrow(HttpException);

    // Unconfigured user throws 404
    state.device = null;
    await expect(
      service.verifyBiometricPatternLogin({
        email: 'patron@gmail.com',
        pattern: '1-4-7-8-9',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
