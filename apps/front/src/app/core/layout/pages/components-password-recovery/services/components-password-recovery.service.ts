import { Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import {
  RECOVERY_COLORS,
  RECOVERY_PATTERNS,
  RECOVERY_TEXTS,
  RECOVERY_TOKEN_TTL_MINUTES,
} from '../consts/components-password-recovery.const';
import type {
  RecoveryActionResult,
  RecoveryTokenState,
} from '../interfaz/components-password-recovery.interfaz';

/**
 * Servicio de recuperación de contraseña en dos pasos (HU-05).
 * Gestiona generación y expiración de tokens temporales de 30 minutos (CA-05.5),
 * respuesta neutra (CA-05.3), validación de contraseña (CA-05.4) y actualización (CA-05.6).
 */
@Injectable()
export class ComponentsPasswordRecoveryService {
  readonly activeToken = signal<RecoveryTokenState | null>(null);

  /** Validador cruzado que exige coincidencia entre nueva contraseña y confirmación */
  static passwordMatchValidator(
    passwordKey: string,
    confirmKey: string,
  ): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const passwordCtrl = group.get(passwordKey);
      const confirmCtrl = group.get(confirmKey);
      if (!passwordCtrl || !confirmCtrl) return null;

      const mismatch =
        !!confirmCtrl.value && passwordCtrl.value !== confirmCtrl.value;

      const currentErrors = confirmCtrl.errors ? { ...confirmCtrl.errors } : {};
      if (mismatch) {
        if (!currentErrors['passwordMismatch']) {
          confirmCtrl.setErrors({ ...currentErrors, passwordMismatch: true });
        }
        return { passwordMismatch: true };
      }

      if (currentErrors['passwordMismatch']) {
        delete currentErrors['passwordMismatch'];
        confirmCtrl.setErrors(
          Object.keys(currentErrors).length > 0 ? currentErrors : null,
        );
      }
      return null;
    };
  }

  /** Paso 1: genera token válido por 30 minutos y retorna siempre el mensaje neutro (CA-05.3, CA-05.5) */
  requestResetLink(
    email: string,
    now: number = Date.now(),
  ): RecoveryActionResult {
    const expiresAt = now + RECOVERY_TOKEN_TTL_MINUTES * 60 * 1000;
    const token = `rec-${now.toString(36)}`;
    this.activeToken.set({
      token,
      email: email.trim().toLowerCase(),
      issuedAt: now,
      expiresAt,
    });

    return {
      ok: true,
      banner: {
        title: RECOVERY_TEXTS.neutralTitle,
        detail: RECOVERY_TEXTS.neutralDetail,
        accentColor: RECOVERY_COLORS.successAccent,
        bgColor: RECOVERY_COLORS.successBg,
        icon: 'pi pi-check-circle',
      },
    };
  }

  /** Verifica vigencia del token de 30 minutos (CA-05.5) */
  isTokenValid(now: number = Date.now()): boolean {
    const token = this.activeToken();
    if (!token) return true;
    return now <= token.expiresAt;
  }

  /** Paso 2: valida token vigente y contraseña alfanumérica (CA-05.4, CA-05.5, CA-05.6) */
  updatePassword(
    newPassword: string,
    now: number = Date.now(),
  ): RecoveryActionResult {
    if (!this.isTokenValid(now)) {
      return {
        ok: false,
        banner: {
          title: RECOVERY_TEXTS.expiredTokenTitle,
          detail: RECOVERY_TEXTS.expiredTokenDetail,
          accentColor: RECOVERY_COLORS.warningAccent,
          bgColor: RECOVERY_COLORS.warningBg,
          icon: 'pi pi-clock',
        },
      };
    }

    if (!RECOVERY_PATTERNS.password.test(newPassword)) {
      return {
        ok: false,
        banner: {
          title: RECOVERY_TEXTS.invalidPasswordTitle,
          detail: RECOVERY_TEXTS.invalidPasswordDetail,
          accentColor: RECOVERY_COLORS.errorAccent,
          bgColor: RECOVERY_COLORS.errorBg,
          icon: 'pi pi-times-circle',
        },
      };
    }

    this.activeToken.set(null);

    return {
      ok: true,
      banner: {
        title: RECOVERY_TEXTS.updatedTitle,
        detail: '',
        accentColor: RECOVERY_COLORS.successAccent,
        bgColor: RECOVERY_COLORS.successBg,
        icon: 'pi pi-check-circle',
        actionLabel: RECOVERY_TEXTS.goToLoginAction,
      },
    };
  }
}
