import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../core/api/services/canchapp-api.service';
import { AppBiometricModal } from './app-biometric-modal.component';
import {
  AppBiometricModalService,
  WEBAUTHN_BROWSER_ADAPTER,
} from './services/app-biometric-modal.service';

const webAuthnBrowserMocks = {
  browserSupportsWebAuthn: vi.fn(() => true),
  startRegistration: vi.fn(),
  startAuthentication: vi.fn(),
};

describe('AppBiometricModal & AppBiometricModalService', () => {
  let fixture: ComponentFixture<AppBiometricModal>;
  let component: AppBiometricModal;
  let apiMock: {
    getBiometricRegisterOptions: ReturnType<typeof vi.fn>;
    verifyBiometricRegistration: ReturnType<typeof vi.fn>;
    confirmBiometricRegistration: ReturnType<typeof vi.fn>;
    getBiometricLoginOptions: ReturnType<typeof vi.fn>;
    verifyBiometricLogin: ReturnType<typeof vi.fn>;
    recordBiometricLoginFailure: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    webAuthnBrowserMocks.browserSupportsWebAuthn.mockReturnValue(true);
    apiMock = {
      getBiometricRegisterOptions: vi.fn(),
      verifyBiometricRegistration: vi.fn(),
      confirmBiometricRegistration: vi.fn(),
      getBiometricLoginOptions: vi.fn(),
      verifyBiometricLogin: vi.fn(),
      recordBiometricLoginFailure: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [AppBiometricModal],
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: WEBAUTHN_BROWSER_ADAPTER, useValue: webAuthnBrowserMocks },
      ],
    });

    fixture = TestBed.createComponent(AppBiometricModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates component, syncs initialEmail on open, and supports fallback to email OTP', () => {
    const fallbackSpy = vi.spyOn(component.fallbackToEmailCode, 'emit');
    const closeSpy = vi.spyOn(component.closed, 'emit');

    fixture.componentRef.setInput('initialEmail', 'player@gmail.com');
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.emailControl.value).toBe('player@gmail.com');
    component.useEmailCodeFallback();
    expect(component.visible()).toBe(false);
    expect(fallbackSpy).toHaveBeenCalledWith('player@gmail.com');

    component.visible.set(true);
    component.onEscape();
    expect(component.visible()).toBe(false);
    expect(closeSpy).toHaveBeenCalledWith(true);
  });

  it('enrolls biometric passkey, requests email OTP, and activates on confirmation', async () => {
    apiMock.getBiometricRegisterOptions.mockReturnValueOnce(
      of({
        options: {
          challenge: 'reg-ch',
          rp: { name: 'CanchApp' },
          user: { id: '1', name: 'a@b.co', displayName: 'Ana' },
          pubKeyCredParams: [],
        },
        user: { id: 'u1', email: 'ana@gmail.com', full_name: 'Ana' },
      }),
    );
    webAuthnBrowserMocks.startRegistration.mockResolvedValueOnce({
      id: 'cred-1',
      rawId: 'cred-1',
      type: 'public-key',
      clientExtensionResults: {},
      response: { clientDataJSON: 'cdj', attestationObject: 'att' },
    });
    apiMock.verifyBiometricRegistration.mockReturnValueOnce(
      of({
        status: 'pending_email',
        deviceId: 'd1',
        deviceName: 'Windows Hello',
        email: 'ana@gmail.com',
        expiresInMinutes: 10,
        message: 'Enviamos un código de 6 dígitos',
      }),
    );

    component.onTabChange('enroll');
    component.emailControl.setValue('ana@gmail.com');
    await component.onEnrollSubmit();

    expect(component.enrollStep()).toBe('confirm-email');
    expect(component.banner()?.type).toBe('info');

    apiMock.confirmBiometricRegistration.mockReturnValueOnce(
      of({
        activated: true,
        deviceId: 'd1',
        deviceName: 'Windows Hello',
        email: 'ana@gmail.com',
        message: 'Biometría activada correctamente.',
      }),
    );
    component.otpCodeControl.setValue('123456');
    await component.onConfirmOtpSubmit();

    expect(component.activeTab()).toBe('login');
    expect(component.enrollStep()).toBe('device');
    expect(component.banner()?.type).toBe('success');
  });

  it('authenticates via WebAuthn assertion and emits authenticated payload', async () => {
    const authSpy = vi.spyOn(component.authenticated, 'emit');
    apiMock.getBiometricLoginOptions.mockReturnValueOnce(
      of({ options: { challenge: 'auth-ch' }, deviceCount: 1 }),
    );
    webAuthnBrowserMocks.startAuthentication.mockResolvedValueOnce({
      id: 'cred-1',
      rawId: 'cred-1',
      type: 'public-key',
      clientExtensionResults: {},
      response: {
        clientDataJSON: 'cdj',
        authenticatorData: 'ad',
        signature: 'sig',
      },
    });
    apiMock.verifyBiometricLogin.mockReturnValueOnce(
      of({
        user: {
          id: 'u1',
          full_name: 'Ana',
          email: 'ana@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'google',
          google_sub: 'sub-1',
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
        device: {
          id: 'd1',
          deviceName: 'Windows Hello',
          lastVerifiedAt: '2026-12-04T20:00:00Z',
        },
      }),
    );

    component.emailControl.setValue('ana@gmail.com');
    await component.onAuthenticateSubmit();

    expect(authSpy).toHaveBeenCalledWith(
      expect.objectContaining({ deviceName: 'Windows Hello' }),
    );
    expect(component.visible()).toBe(false);
  });

  it('handles 404 unconfigured, 429 lockout, DOM cancellation, and unsupported WebAuthn', async () => {
    const bioService = fixture.debugElement.injector.get(
      AppBiometricModalService,
    );

    apiMock.getBiometricLoginOptions.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { message: 'No tienes huella o rostro activo.' },
          }),
      ),
    );
    const res404 = await bioService.authenticateWithBiometrics('ana@gmail.com');
    expect(res404.banner.type).toBe('warning');

    apiMock.getBiometricLoginOptions.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { message: 'Biometría bloqueada tras 3 intentos.' },
          }),
      ),
    );
    const res429 = await bioService.authenticateWithBiometrics('ana@gmail.com');
    expect(res429.banner.type).toBe('error');

    apiMock.getBiometricLoginOptions.mockReturnValueOnce(
      of({ options: { challenge: 'ch' }, deviceCount: 1 }),
    );
    const abortErr = new Error('Cancelled');
    abortErr.name = 'NotAllowedError';
    webAuthnBrowserMocks.startAuthentication.mockRejectedValueOnce(abortErr);
    apiMock.recordBiometricLoginFailure.mockReturnValueOnce(
      of({ failedAttempts: 1, remainingAttempts: 2, blocked: false }),
    );
    const resCancel =
      await bioService.authenticateWithBiometrics('ana@gmail.com');
    expect(resCancel.banner.detail).toContain('1/3');

    webAuthnBrowserMocks.browserSupportsWebAuthn.mockReturnValue(false);
    const unsupported =
      await bioService.authenticateWithBiometrics('ana@gmail.com');
    expect(unsupported.ok).toBe(false);
    expect(unsupported.banner.title).toContain('sin soporte');

    const unsupportedEnroll =
      await bioService.enrollBiometrics('ana@gmail.com');
    expect(unsupportedEnroll.ok).toBe(false);
    expect(unsupportedEnroll.banner.title).toContain('sin soporte');

    webAuthnBrowserMocks.browserSupportsWebAuthn.mockReturnValue(true);
    apiMock.getBiometricRegisterOptions.mockReturnValueOnce(
      of({ options: { challenge: 'reg-ch' } }),
    );
    webAuthnBrowserMocks.startRegistration.mockRejectedValueOnce(abortErr);
    const enrollCancel = await bioService.enrollBiometrics('ana@gmail.com');
    expect(enrollCancel.banner.type).toBe('warning');

    apiMock.confirmBiometricRegistration.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'Código expirado' },
          }),
      ),
    );
    const otpFail = await bioService.confirmBiometricEmailCode(
      'ana@gmail.com',
      '000000',
    );
    expect(otpFail.ok).toBe(false);
    expect(otpFail.banner.detail).toBe('Código expirado');

    apiMock.getBiometricLoginOptions.mockReturnValueOnce(
      of({ options: { challenge: 'ch' }, deviceCount: 1 }),
    );
    webAuthnBrowserMocks.startAuthentication.mockRejectedValueOnce(abortErr);
    apiMock.recordBiometricLoginFailure.mockReturnValueOnce(
      of({ failedAttempts: 3, remainingAttempts: 0, blocked: true }),
    );
    const resBlocked =
      await bioService.authenticateWithBiometrics('ana@gmail.com');
    expect(resBlocked.banner.type).toBe('error');
  });
});
