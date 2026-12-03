import '@angular/compiler';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { FormControl, FormGroup } from '@angular/forms';
import {
  AUTH_DEMO_USERS,
  AUTH_LIMITS,
  AUTH_MESSAGES,
  AUTH_PATTERNS,
} from './consts/auth.const';
import { AuthService } from './services/auth.service';

describe('AuthService & Auth rules', () => {
  let service: AuthService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new AuthService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should log in with valid demo credentials (HU-02)', () => {
    const demo = AUTH_DEMO_USERS[0];
    const result = service.login({
      email: demo.email,
      password: demo.password,
    });

    expect(result.ok).toBe(true);
    expect(service.currentUser()?.email).toBe(demo.email);
    expect(service.failedAttempts()).toBe(0);
  });

  it('should trigger CA-02.4 error and lock out after 5 failed attempts (CA-02.5)', () => {
    for (let i = 1; i < AUTH_LIMITS.maxLoginAttempts; i++) {
      const res = service.triggerSimulatedError();
      expect(res.ok).toBe(false);
      expect(res.banner.title).toBe(AUTH_MESSAGES.loginInvalidTitle);
      expect(service.isLockedOut()).toBe(false);
    }

    const fifth = service.triggerSimulatedError();
    expect(fifth.ok).toBe(false);
    expect(fifth.banner.title).toBe(AUTH_MESSAGES.lockoutTitle);
    expect(service.isLockedOut()).toBe(true);
    expect(service.lockoutCountdown()).toBe('15:00');
  });

  it('should unlock automatically once the 15-minute countdown expires', () => {
    for (let i = 0; i < AUTH_LIMITS.maxLoginAttempts; i++) {
      service.triggerSimulatedError();
    }
    expect(service.isLockedOut()).toBe(true);

    vi.advanceTimersByTime(AUTH_LIMITS.lockoutMinutes * 60 * 1000);
    expect(service.isLockedOut()).toBe(false);
    expect(service.failedAttempts()).toBe(0);
  });

  it('should register a new user and reject duplicate email (CA-01.6, CA-01.7)', () => {
    const first = service.register({
      fullName: 'Laura Gómez',
      email: 'laura@canchapp.com',
      password: 'Password1',
      role: 'deportista',
    });
    expect(first.ok).toBe(true);
    expect(first.banner.title).toBe(AUTH_MESSAGES.registerSuccessTitle);

    const duplicate = service.register({
      fullName: 'Laura Duplicada',
      email: 'LAURA@canchapp.com',
      password: 'Password1',
      role: 'admin',
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.banner.type).toBe('error');
  });

  it('should validate matching passwords via passwordMatchValidator (CA-01.5)', () => {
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
  });

  it('should validate name and password regex patterns (CA-01.2, CA-01.4)', () => {
    expect(AUTH_PATTERNS.fullName.test('María José')).toBe(true);
    expect(AUTH_PATTERNS.fullName.test('A1')).toBe(false);

    expect(AUTH_PATTERNS.password.test('CanchApp1')).toBe(true);
    expect(AUTH_PATTERNS.password.test('12345')).toBe(false);
  });

  it('should handle Google login acceptance and cancellation (HU-03)', () => {
    const cancelled = service.completeGoogleLogin(false);
    expect(cancelled.ok).toBe(false);
    expect(cancelled.banner.title).toBe(AUTH_MESSAGES.googleCancelledTitle);

    const accepted = service.completeGoogleLogin(true);
    expect(accepted.ok).toBe(true);
    expect(accepted.user?.provider).toBe('google');
  });

  it('should block biometrics after 3 failed attempts (CA-04.3)', () => {
    service.handleBiometricAttempt(false);
    service.handleBiometricAttempt(false);
    expect(service.isBiometricBlocked()).toBe(false);

    const third = service.handleBiometricAttempt(false);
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
