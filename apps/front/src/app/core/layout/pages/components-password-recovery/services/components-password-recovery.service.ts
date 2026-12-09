import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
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
 * Servicio de recuperación de contraseña conectado a password-reset-tokens y users (HU-05).
 */
@Injectable()
export class ComponentsPasswordRecoveryService {
  private readonly api = inject(CanchappApiService);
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

  /** Paso 1: solicita enlace real de recuperación por correo y retorna mensaje neutro (CA-05.3, CA-05.5) */
  async requestResetLink(
    email: string,
    now: number = Date.now(),
  ): Promise<RecoveryActionResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const expiresAt = now + RECOVERY_TOKEN_TTL_MINUTES * 60 * 1000;
    const redirectBaseUrl =
      typeof window !== 'undefined' ? window.location.origin : undefined;

    try {
      await firstValueFrom(
        this.api.requestPasswordResetLink({
          email: normalizedEmail,
          redirectBaseUrl,
        }),
      );
    } catch {
      // Por seguridad (CA-05.3) se mantiene siempre el mensaje neutro
    }

    this.activeToken.set({
      id: null,
      userId: null,
      token: '',
      email: normalizedEmail,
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

  /** Valida si el token recibido en el enlace del correo sigue vigente */
  async validateRecoveryToken(
    token: string,
  ): Promise<RecoveryActionResult | null> {
    try {
      const res = await firstValueFrom(
        this.api.validatePasswordResetToken(token),
      );
      if (!res.valid) {
        return this.buildExpiredTokenResult();
      }
      return null;
    } catch {
      return null;
    }
  }

  /** Verifica vigencia del token de 30 minutos (CA-05.5) */
  isTokenValid(now: number = Date.now()): boolean {
    const token = this.activeToken();
    if (!token) return true;
    return now <= token.expiresAt;
  }

  /** Paso 2: valida el token del enlace, actualiza la contraseña y envía confirmación por correo (CA-05.4, CA-05.5, CA-05.6) */
  async updatePassword(
    newPassword: string,
    now: number = Date.now(),
    tokenOverride?: string,
  ): Promise<RecoveryActionResult> {
    if (!this.isTokenValid(now)) {
      return this.buildExpiredTokenResult();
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

    const rawToken = (tokenOverride ?? this.activeToken()?.token ?? '').trim();
    if (!rawToken) {
      return this.buildExpiredTokenResult();
    }

    try {
      await firstValueFrom(
        this.api.resetPasswordWithToken({
          token: rawToken,
          newPassword,
        }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 400) {
        return this.buildExpiredTokenResult();
      }
      return {
        ok: false,
        banner: {
          title: 'No fue posible actualizar la contraseña',
          detail: 'Verifica tu conexión o solicita un nuevo enlace.',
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
        detail:
          'Te enviamos un mensaje de confirmación a tu correo electrónico.',
        accentColor: RECOVERY_COLORS.successAccent,
        bgColor: RECOVERY_COLORS.successBg,
        icon: 'pi pi-check-circle',
        actionLabel: RECOVERY_TEXTS.goToLoginAction,
      },
    };
  }

  private buildExpiredTokenResult(): RecoveryActionResult {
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
}
