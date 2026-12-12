import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import { firstValueFrom } from 'rxjs';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import {
  APP_BIOMETRIC_MODAL_COLORS,
  APP_BIOMETRIC_MODAL_CONFIG,
} from '../consts/app-biometric-modal.const';
import type { BiometricOperationResult } from '../interfaz/app-biometric-modal.interfaz';

export interface WebAuthnBrowserAdapter {
  browserSupportsWebAuthn: typeof browserSupportsWebAuthn;
  startRegistration: typeof startRegistration;
  startAuthentication: typeof startAuthentication;
}

export const WEBAUTHN_BROWSER_ADAPTER =
  new InjectionToken<WebAuthnBrowserAdapter>('WEBAUTHN_BROWSER_ADAPTER', {
    providedIn: 'root',
    factory: () => ({
      browserSupportsWebAuthn,
      startRegistration,
      startAuthentication,
    }),
  });

@Injectable()
export class AppBiometricModalService {
  private readonly api = inject(CanchappApiService);
  private readonly doc = inject(DOCUMENT, { optional: true });
  private readonly webAuthn = inject(WEBAUTHN_BROWSER_ADAPTER);

  supportsBiometrics(): boolean {
    return this.webAuthn.browserSupportsWebAuthn();
  }

  detectDeviceName(): string {
    const ua = this.doc?.defaultView?.navigator?.userAgent ?? '';
    if (/iPhone|iPad/i.test(ua)) return 'Face ID / Touch ID en iOS';
    if (/Android/i.test(ua)) return 'Huella / Rostro en Android';
    if (/Windows/i.test(ua)) return 'Windows Hello';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'Touch ID en macOS';
    return 'Dispositivo WebAuthn';
  }

  getRememberedEmail(): string {
    try {
      return (
        this.doc?.defaultView?.localStorage?.getItem(
          APP_BIOMETRIC_MODAL_CONFIG.storageEmailKey,
        ) ?? ''
      );
    } catch {
      return '';
    }
  }

  saveRememberedEmail(email: string): void {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return;
    }
    try {
      this.doc?.defaultView?.localStorage?.setItem(
        APP_BIOMETRIC_MODAL_CONFIG.storageEmailKey,
        normalized,
      );
    } catch {
      // Storage unavailable
    }
  }

  async authenticateWithBiometrics(
    rawEmail: string,
  ): Promise<BiometricOperationResult> {
    const email = rawEmail.trim().toLowerCase();
    if (!this.supportsBiometrics()) {
      return this.errorResult(
        'Navegador sin soporte WebAuthn',
        'Este navegador o contexto no permite usar huella o Face ID. Ingresa validando un código por correo.',
      );
    }

    try {
      const { options } = await firstValueFrom(
        this.api.getBiometricLoginOptions(email),
      );
      const assertion = await this.webAuthn.startAuthentication({
        optionsJSON: options,
      });
      const verified = await firstValueFrom(
        this.api.verifyBiometricLogin({ email, response: assertion }),
      );
      this.saveRememberedEmail(email);

      return {
        ok: true,
        authPayload: {
          user: verified.user,
          deviceName: verified.device.deviceName,
        },
        banner: {
          type: 'success',
          title: 'Identidad biométrica verificada',
          detail: `Acceso confirmado desde ${verified.device.deviceName}. Revisa tu correo para ver la alerta de seguridad.`,
          accentColor: APP_BIOMETRIC_MODAL_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return this.handleBiometricAuthError(error, email);
    }
  }

  async enrollBiometrics(
    rawEmail: string,
    rawDeviceName?: string,
  ): Promise<BiometricOperationResult> {
    const email = rawEmail.trim().toLowerCase();
    if (!this.supportsBiometrics()) {
      return this.errorResult(
        'Navegador sin soporte WebAuthn',
        'Usa Chrome, Edge o Safari con lector biométrico activo, o ingresa mediante código por correo.',
      );
    }

    const deviceName = rawDeviceName?.trim() || this.detectDeviceName();
    try {
      const { options } = await firstValueFrom(
        this.api.getBiometricRegisterOptions({
          email,
          device_name: deviceName,
        }),
      );
      const attestation = await this.webAuthn.startRegistration({
        optionsJSON: options,
      });
      const res = await firstValueFrom(
        this.api.verifyBiometricRegistration({
          email,
          device_name: deviceName,
          response: attestation,
        }),
      );
      this.saveRememberedEmail(email);

      return {
        ok: true,
        nextEnrollStep: 'confirm-email',
        banner: {
          type: 'info',
          title: 'Confirma el código enviado a tu correo',
          detail: `${res.message} (expira en ${res.expiresInMinutes} min).`,
          accentColor: APP_BIOMETRIC_MODAL_COLORS.info,
          icon: 'pi pi-envelope',
        },
      };
    } catch (error) {
      if (this.isUserCancelledDomError(error)) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Registro biométrico cancelado',
            detail:
              'Cancelaste la solicitud del sensor o no completaste la verificación en tu dispositivo.',
            accentColor: APP_BIOMETRIC_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }

      return this.errorResult(
        'No se pudo registrar la biometría',
        this.extractErrorMessage(
          error,
          'Verifica que el correo exista y tenga SMTP activo en el servidor.',
        ),
      );
    }
  }

  async confirmBiometricEmailCode(
    rawEmail: string,
    rawCode: string,
  ): Promise<BiometricOperationResult> {
    const email = rawEmail.trim().toLowerCase();
    const code = rawCode.trim();
    try {
      const res = await firstValueFrom(
        this.api.confirmBiometricRegistration({ email, code }),
      );
      this.saveRememberedEmail(email);
      return {
        ok: true,
        nextEnrollStep: 'device',
        switchToLoginTab: true,
        banner: {
          type: 'success',
          title: 'Biometría activada',
          detail: `${res.message} Ya puedes presionar "${'Verificar huella o Face ID'}".`,
          accentColor: APP_BIOMETRIC_MODAL_COLORS.success,
          icon: 'pi pi-shield',
        },
      };
    } catch (error) {
      return this.errorResult(
        'Código de activación inválido',
        this.extractErrorMessage(
          error,
          'Revisa el código de 6 dígitos enviado a tu correo.',
        ),
      );
    }
  }

  private async handleBiometricAuthError(
    error: unknown,
    email: string,
  ): Promise<BiometricOperationResult> {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 429) {
        return this.errorResult(
          'Biometría bloqueada (3 intentos fallidos)',
          this.extractErrorMessage(
            error,
            'Superaste los 3 intentos permitidos. Valida tu ingreso mediante código por correo.',
          ),
        );
      }
      if (error.status === 404) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Biometría no activada',
            detail: this.extractErrorMessage(
              error,
              'Primero activa tu huella o Face ID en la pestaña "Activar dispositivo".',
            ),
            accentColor: APP_BIOMETRIC_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }
      return this.errorResult(
        'No se pudo verificar tu biometría',
        this.extractErrorMessage(
          error,
          'Intenta nuevamente o ingresa validando un código por correo.',
        ),
      );
    }

    if (this.isUserCancelledDomError(error)) {
      try {
        const failRes = await firstValueFrom(
          this.api.recordBiometricLoginFailure(email),
        );
        if (failRes.blocked) {
          return this.errorResult(
            'Biometría bloqueada (3 intentos fallidos)',
            'Alcanzaste los 3 intentos permitidos. Usa el código por correo para ingresar.',
          );
        }
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Verificación biométrica no completada',
            detail: `Intentos fallidos: ${failRes.failedAttempts}/${APP_BIOMETRIC_MODAL_CONFIG.maxAttempts}. Quedan ${failRes.remainingAttempts}.`,
            accentColor: APP_BIOMETRIC_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      } catch {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Lectura biométrica cancelada',
            detail:
              'Puedes intentarlo otra vez o ingresar con código por correo.',
            accentColor: APP_BIOMETRIC_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }
    }

    return this.errorResult(
      'Error en el lector biométrico',
      'No fue posible completar la lectura en este dispositivo. Usa el código por correo.',
    );
  }

  private isUserCancelledDomError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }
    return (
      error.name === 'NotAllowedError' ||
      error.name === 'AbortError' ||
      error.name === 'InvalidStateError'
    );
  }

  private errorResult(title: string, detail: string): BiometricOperationResult {
    return {
      ok: false,
      banner: {
        type: 'error',
        title,
        detail,
        accentColor: APP_BIOMETRIC_MODAL_COLORS.error,
        icon: 'pi pi-times-circle',
      },
    };
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (
      error instanceof HttpErrorResponse &&
      typeof error.error?.message === 'string' &&
      error.error.message.trim()
    ) {
      return error.error.message;
    }
    return fallback;
  }
}
