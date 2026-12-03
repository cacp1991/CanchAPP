import '@angular/compiler';
import { describe, it, expect, beforeEach } from 'vitest';
import { FormControl, FormGroup } from '@angular/forms';
import {
  RECOVERY_PATTERNS,
  RECOVERY_TEXTS,
  RECOVERY_TOKEN_TTL_MINUTES,
} from './consts/components-password-recovery.const';
import { ComponentsPasswordRecoveryService } from './services/components-password-recovery.service';

describe('ComponentsPasswordRecoveryService (HU-05)', () => {
  let service: ComponentsPasswordRecoveryService;

  beforeEach(() => {
    service = new ComponentsPasswordRecoveryService();
  });

  it('should generate a 30-minute token and return neutral message (CA-05.3, CA-05.5)', () => {
    const now = 1_700_000_000_000;
    const result = service.requestResetLink(
      'cristian.calderon@ibero.edu.co',
      now,
    );

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(RECOVERY_TEXTS.neutralTitle);
    expect(result.banner.detail).toBe(RECOVERY_TEXTS.neutralDetail);

    const token = service.activeToken();
    expect(token?.expiresAt).toBe(now + RECOVERY_TOKEN_TTL_MINUTES * 60 * 1000);
    expect(service.isTokenValid(now + 29 * 60 * 1000)).toBe(true);
    expect(service.isTokenValid(now + 31 * 60 * 1000)).toBe(false);
  });

  it('should reject password update once the 30-minute token expires (CA-05.5)', () => {
    const now = 1_700_000_000_000;
    service.requestResetLink('user@canchapp.com', now);

    const expired = service.updatePassword(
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

  it('should update password cleanly and expose Ir a Ingresar action (CA-05.6)', () => {
    const now = 1_700_000_000_000;
    service.requestResetLink('user@canchapp.com', now);

    const updated = service.updatePassword('CanchApp2026', now + 5 * 60 * 1000);
    expect(updated.ok).toBe(true);
    expect(updated.banner.title).toBe(RECOVERY_TEXTS.updatedTitle);
    expect(updated.banner.actionLabel).toBe(RECOVERY_TEXTS.goToLoginAction);
    expect(service.activeToken()).toBeNull();
  });
});
