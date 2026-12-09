import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { of } from 'rxjs';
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
    getUsers: ReturnType<typeof vi.fn>;
    createPasswordResetToken: ReturnType<typeof vi.fn>;
    consumePasswordResetToken: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
  };
  let service: ComponentsPasswordRecoveryService;

  beforeEach(() => {
    apiMock = {
      getUsers: vi.fn(() => of([{ id: 'u-uuid-1' }])),
      createPasswordResetToken: vi.fn(() => of({ id: 'tok-uuid-1' })),
      consumePasswordResetToken: vi.fn(() => of({ id: 'tok-uuid-1' })),
      updateUser: vi.fn(() => of({ id: 'u-uuid-1' })),
    };
    const injector = Injector.create({
      providers: [{ provide: CanchappApiService, useValue: apiMock }],
    });
    service = runInInjectionContext(
      injector,
      () => new ComponentsPasswordRecoveryService(),
    );
  });

  it('should generate a 30-minute token in API and return neutral message (CA-05.3, CA-05.5)', async () => {
    const now = 1_700_000_000_000;
    const result = await service.requestResetLink('user@canchapp.com', now);

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(RECOVERY_TEXTS.neutralTitle);
    expect(result.banner.detail).toBe(RECOVERY_TEXTS.neutralDetail);
    expect(apiMock.createPasswordResetToken).toHaveBeenCalled();

    const token = service.activeToken();
    expect(token?.id).toBe('tok-uuid-1');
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

  it('should consume token and update password via API (CA-05.6)', async () => {
    const now = 1_700_000_000_000;
    await service.requestResetLink('user@canchapp.com', now);

    const updated = await service.updatePassword(
      'CanchApp2026',
      now + 5 * 60 * 1000,
    );
    expect(updated.ok).toBe(true);
    expect(updated.banner.title).toBe(RECOVERY_TEXTS.updatedTitle);
    expect(apiMock.consumePasswordResetToken).toHaveBeenCalledWith(
      'tok-uuid-1',
    );
    expect(apiMock.updateUser).toHaveBeenCalledWith('u-uuid-1', {
      password: 'CanchApp2026',
    });
    expect(service.activeToken()).toBeNull();
  });
});
