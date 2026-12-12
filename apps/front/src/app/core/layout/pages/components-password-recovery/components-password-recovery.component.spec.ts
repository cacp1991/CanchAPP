import '@angular/compiler';
import { HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import {
  RECOVERY_PATTERNS,
  RECOVERY_TEXTS,
  RECOVERY_TOKEN_TTL_MINUTES,
} from './consts/components-password-recovery.const';
import { ComponentsPasswordRecoveryService } from './services/components-password-recovery.service';

describe('ComponentsPasswordRecoveryService (HU-05, API connected)', () => {
  let apiMock: {
    requestPasswordResetLink: ReturnType<typeof vi.fn>;
    validatePasswordResetToken: ReturnType<typeof vi.fn>;
    resetPasswordWithToken: ReturnType<typeof vi.fn>;
  };
  let service: ComponentsPasswordRecoveryService;

  beforeEach(() => {
    apiMock = {
      requestPasswordResetLink: vi.fn(() =>
        of({ sent: true, message: 'ok' }),
      ),
      validatePasswordResetToken: vi.fn(() => of({ valid: true })),
      resetPasswordWithToken: vi.fn(() => of({ ok: true, message: 'ok' })),
    };
    const injector = Injector.create({
      providers: [{ provide: CanchappApiService, useValue: apiMock }],
    });
    service = runInInjectionContext(
      injector,
      () => new ComponentsPasswordRecoveryService(),
    );
  });

  it('should request reset link via API and return neutral message (CA-05.3, CA-05.5)', async () => {
    const now = 1_700_000_000_000;
    const result = await service.requestResetLink('user@canchapp.com', now);

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(RECOVERY_TEXTS.neutralTitle);
    expect(result.banner.detail).toBe(RECOVERY_TEXTS.neutralDetail);
    expect(apiMock.requestPasswordResetLink).toHaveBeenCalledWith({
      email: 'user@canchapp.com',
      redirectBaseUrl: expect.any(String),
    });

    const token = service.activeToken();
    expect(token?.expiresAt).toBe(now + RECOVERY_TOKEN_TTL_MINUTES * 60 * 1000);
    expect(service.isTokenValid(now + 29 * 60 * 1000)).toBe(true);
    expect(service.isTokenValid(now + 31 * 60 * 1000)).toBe(false);
  });

  it('should reject password update once the 30-minute token expires (CA-05.5)', async () => {
    const now = 1_700_000_000_000;
    await service.requestResetLink('user@canchapp.com', now);

    const expired = await service.updatePassword(
      'CanchApp2026',
      now + 31 * 60 * 1000,
      'raw-token-1',
    );
    expect(expired.ok).toBe(false);
    expect(expired.banner.title).toBe(RECOVERY_TEXTS.expiredTokenTitle);
  });

  it('should validate alphanumeric password 8-16 chars (CA-05.4)', () => {
    expect(RECOVERY_PATTERNS.password.test('CanchApp2026')).toBe(true);
    expect(RECOVERY_PATTERNS.password.test('short1')).toBe(false);
    expect(RECOVERY_PATTERNS.password.test('onlyletters')).toBe(false);
  });

  it('should enforce matching passwords via passwordMatchValidator', () => {
    const group = new FormGroup(
      {
        newPassword: new FormControl('CanchApp2026'),
        confirmPassword: new FormControl('Mismatch123'),
      },
      {
        validators: [
          ComponentsPasswordRecoveryService.passwordMatchValidator(
            'newPassword',
            'confirmPassword',
          ),
        ],
      },
    );
    expect(group.controls.confirmPassword.errors?.['passwordMismatch']).toBe(
      true,
    );
    group.controls.confirmPassword.setValue('CanchApp2026');
    expect(group.controls.confirmPassword.errors).toBeNull();
  });

  it('should reset password with token via API (CA-05.6)', async () => {
    const now = 1_700_000_000_000;
    await service.requestResetLink('user@canchapp.com', now);

    const updated = await service.updatePassword(
      'CanchApp2026',
      now + 5 * 60 * 1000,
      'raw-token-1',
    );
    expect(updated.ok).toBe(true);
    expect(updated.banner.title).toBe(RECOVERY_TEXTS.updatedTitle);
    expect(apiMock.resetPasswordWithToken).toHaveBeenCalledWith({
      token: 'raw-token-1',
      newPassword: 'CanchApp2026',
    });
    expect(service.activeToken()).toBeNull();
  });

  it('should validate recovery token and handle invalid or error responses', async () => {
    expect(await service.validateRecoveryToken('valid-tok')).toBeNull();

    apiMock.validatePasswordResetToken.mockReturnValueOnce(
      of({ valid: false, reason: 'expired' }),
    );
    const invalid = await service.validateRecoveryToken('expired-tok');
    expect(invalid?.ok).toBe(false);
    expect(invalid?.banner.title).toBe(RECOVERY_TEXTS.expiredTokenTitle);

    apiMock.validatePasswordResetToken.mockReturnValueOnce(
      throwError(() => new Error('network')),
    );
    expect(await service.validateRecoveryToken('err-tok')).toBeNull();
  });

  it('should handle invalid password, missing token, 400 and 500 errors on updatePassword', async () => {
    const invalidPwd = await service.updatePassword('weak', Date.now(), 'tok');
    expect(invalidPwd.ok).toBe(false);
    expect(invalidPwd.banner.title).toBe(RECOVERY_TEXTS.invalidPasswordTitle);

    const missingTok = await service.updatePassword(
      'CanchApp2026',
      Date.now(),
      '',
    );
    expect(missingTok.ok).toBe(false);
    expect(missingTok.banner.title).toBe(RECOVERY_TEXTS.expiredTokenTitle);

    apiMock.resetPasswordWithToken.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 400 })),
    );
    const badReq = await service.updatePassword(
      'CanchApp2026',
      Date.now(),
      'tok',
    );
    expect(badReq.ok).toBe(false);
    expect(badReq.banner.title).toBe(RECOVERY_TEXTS.expiredTokenTitle);

    apiMock.resetPasswordWithToken.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    const srvErr = await service.updatePassword(
      'CanchApp2026',
      Date.now(),
      'tok',
    );
    expect(srvErr.ok).toBe(false);
    expect(srvErr.banner.title).toBe('No fue posible actualizar la contraseña');
  });
});
