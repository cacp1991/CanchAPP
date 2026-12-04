import '@angular/compiler';
import { HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import {
  AUTH_LIMITS,
  AUTH_MESSAGES,
  AUTH_PATTERNS,
} from './consts/auth.const';
import { AuthService } from './services/auth.service';

describe('AuthService & Auth rules (connected to API)', () => {
  let apiMock: {
    loginUser: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    getUsers: ReturnType<typeof vi.fn>;
    requestGoogleCode: ReturnType<typeof vi.fn>;
    verifyGoogleCode: ReturnType<typeof vi.fn>;
    getBiometricDevices: ReturnType<typeof vi.fn>;
    verifyBiometricDevice: ReturnType<typeof vi.fn>;
  };
  let service: AuthService;

  beforeEach(() => {
    vi.useFakeTimers();
    apiMock = {
      loginUser: vi.fn(),
      createUser: vi.fn(),
      getUsers: vi.fn(),
      requestGoogleCode: vi.fn(),
      verifyGoogleCode: vi.fn(),
      getBiometricDevices: vi.fn(),
      verifyBiometricDevice: vi.fn(),
    };

    const injector = Injector.create({
      providers: [{ provide: CanchappApiService, useValue: apiMock }],
    });
    service = runInInjectionContext(injector, () => new AuthService());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should log in against POST /api/users/login (HU-02)', async () => {
    apiMock.loginUser.mockReturnValueOnce(
      of({
        id: 'user-uuid-1',
        full_name: 'Deportista Activo',
        email: 'player@canchapp.co',
        password_hash: null,
        role: 'deportista',
        auth_provider: 'email',
        google_sub: null,
        failed_login_attempts: 0,
        locked_until: null,
        created_at: '',
        updated_at: '',
      }),
    );

    const result = await service.login({
      email: 'player@canchapp.co',
      password: 'CanchApp1',
    });

    expect(result.ok).toBe(true);
    expect(service.currentUser()?.email).toBe('player@canchapp.co');
    expect(service.failedAttempts()).toBe(0);
  });

  it('should handle 401/403 lockout and simulated error CA-02.4 / CA-02.5', async () => {
    apiMock.loginUser.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );
    const locked = await service.login({
      email: 'player@canchapp.co',
      password: 'bad',
    });
    expect(locked.ok).toBe(false);
    expect(locked.banner.title).toBe(AUTH_MESSAGES.lockoutTitle);
    expect(service.isLockedOut()).toBe(true);
    expect(service.lockoutCountdown()).toBe('15:00');

    vi.advanceTimersByTime(AUTH_LIMITS.lockoutMinutes * 60 * 1000);
    expect(service.isLockedOut()).toBe(false);

    for (let i = 1; i < AUTH_LIMITS.maxLoginAttempts; i++) {
      const res = service.triggerSimulatedError();
      expect(res.ok).toBe(false);
      expect(res.banner.title).toBe(AUTH_MESSAGES.loginInvalidTitle);
    }
    const fifth = service.triggerSimulatedError();
    expect(fifth.banner.title).toBe(AUTH_MESSAGES.lockoutTitle);
  });

  it('should register a new user and map HTTP 409 duplicate email (CA-01.6, CA-01.7)', async () => {
    apiMock.createUser.mockReturnValueOnce(
      of({
        id: 'user-uuid-2',
        full_name: 'Laura Gómez',
        email: 'laura@canchapp.com',
        password_hash: null,
        role: 'deportista',
        auth_provider: 'email',
        google_sub: null,
        failed_login_attempts: 0,
        locked_until: null,
        created_at: '',
        updated_at: '',
      }),
    );
    const first = await service.register({
      fullName: 'Laura Gómez',
      email: 'laura@canchapp.com',
      password: 'Password1',
      role: 'deportista',
    });
    expect(first.ok).toBe(true);
    expect(first.banner.title).toBe(AUTH_MESSAGES.registerSuccessTitle);

    apiMock.createUser.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    const duplicate = await service.register({
      fullName: 'Laura Duplicada',
      email: 'LAURA@canchapp.com',
      password: 'Password1',
      role: 'admin',
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.banner.type).toBe('error');
  });

  it('should validate matching passwords and regex patterns (CA-01.2..CA-01.5)', () => {
    const group = new FormGroup(
      {
        password: new FormControl('Abcdef12'),
        confirmPassword: new FormControl('Different1'),
      },
      {
        validators: [
          AuthService.passwordMatchValidator('password', 'confirmPassword'),
        ],
      },
    );
    expect(group.controls.confirmPassword.errors?.['passwordMismatch']).toBe(
      true,
    );
    group.controls.confirmPassword.setValue('Abcdef12');
    expect(group.controls.confirmPassword.errors).toBeNull();

    expect(AUTH_PATTERNS.fullName.test('María José')).toBe(true);
    expect(AUTH_PATTERNS.fullName.test('A1')).toBe(false);
    expect(AUTH_PATTERNS.password.test('CanchApp1')).toBe(true);
    expect(AUTH_PATTERNS.password.test('12345')).toBe(false);
  });

  it('should handle Google login acceptance and cancellation via API (HU-03)', async () => {
    const cancelled = await service.completeGoogleLogin(false);
    expect(cancelled.ok).toBe(false);
    expect(cancelled.banner.title).toBe(AUTH_MESSAGES.googleCancelledTitle);

    apiMock.getUsers.mockReturnValueOnce(of([]));
    apiMock.createUser.mockReturnValueOnce(
      of({
        id: 'google-uuid',
        full_name: 'Ana Google',
        email: 'ana@gmail.com',
        password_hash: null,
        role: 'deportista',
        auth_provider: 'google',
        google_sub: 'google-ana@gmail.com',
        failed_login_attempts: 0,
        locked_until: null,
        created_at: '',
        updated_at: '',
      }),
    );

    const accepted = await service.completeGoogleLogin(true, 'ana@gmail.com');
    expect(accepted.ok).toBe(true);
    expect(accepted.user?.provider).toBe('google');
  });

  it('should request and verify 6-digit Google OTP code via SMTP endpoints', async () => {
    const missingEmail = await service.requestGoogleCode('   ');
    expect(missingEmail.ok).toBe(false);
    expect(missingEmail.banner.title).toBe(AUTH_MESSAGES.googleMissingEmailTitle);

    apiMock.requestGoogleCode.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 503,
            error: { message: 'El servicio SMTP no está configurado.' },
          }),
      ),
    );
    const smtpDown = await service.requestGoogleCode('ana@gmail.com');
    expect(smtpDown.ok).toBe(false);
    expect(smtpDown.banner.detail).toContain('SMTP no está configurado');

    apiMock.requestGoogleCode.mockReturnValueOnce(
      of({
        sent: true,
        email: 'ana@gmail.com',
        expiresInMinutes: 10,
        message: 'Código de verificación enviado a ana@gmail.com',
      }),
    );
    const sent = await service.requestGoogleCode('ana@gmail.com', 'Ana Google');
    expect(sent.ok).toBe(true);
    expect(sent.banner.title).toBe(AUTH_MESSAGES.googleCodeSentTitle);

    apiMock.verifyGoogleCode.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Código de verificación incorrecto.' },
          }),
      ),
    );
    const invalidCode = await service.verifyGoogleCode('ana@gmail.com', '000000');
    expect(invalidCode.ok).toBe(false);
    expect(invalidCode.banner.detail).toBe('Código de verificación incorrecto.');

    apiMock.verifyGoogleCode.mockReturnValueOnce(
      of({
        isNewUser: true,
        user: {
          id: 'google-otp-uuid',
          full_name: 'Ana Google',
          email: 'ana@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'google',
          google_sub: 'google-ana@gmail.com',
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
      }),
    );
    const verified = await service.verifyGoogleCode(
      'ana@gmail.com',
      '123456',
      'Ana Google',
    );
    expect(verified.ok).toBe(true);
    expect(verified.user?.provider).toBe('google');
    expect(service.currentUser()?.email).toBe('ana@gmail.com');
  });

  it('should block biometrics after 3 failed attempts via backend (CA-04.3)', async () => {
    apiMock.getUsers.mockReturnValue(
      of([
        {
          id: 'u-bio',
          full_name: 'Player Bio',
          email: 'bio@canchapp.co',
          role: 'deportista',
          auth_provider: 'email',
        },
      ]),
    );
    apiMock.getBiometricDevices.mockReturnValue(of([{ id: 'dev-1' }]));
    apiMock.verifyBiometricDevice.mockReturnValueOnce(
      of({ id: 'dev-1', enabled: false, failed_attempts: 3 }),
    );

    const third = await service.handleBiometricAttempt(false, 'bio@canchapp.co');
    expect(third.ok).toBe(false);
    expect(service.isBiometricBlocked()).toBe(true);
    expect(third.banner.title).toBe(AUTH_MESSAGES.biometricBlockedTitle);
  });

  it('should return neutral recovery message and enable guest mode (HU-05, HU-06)', () => {
    const recovery = service.requestPasswordRecovery();
    expect(recovery.ok).toBe(true);
    expect(recovery.banner.detail).toBe(AUTH_MESSAGES.recoveryDetail);

    const guest = service.enterGuestMode();
    expect(guest.ok).toBe(true);
    expect(service.isGuest()).toBe(true);
    expect(service.currentUser()).toBeNull();
  });
});
