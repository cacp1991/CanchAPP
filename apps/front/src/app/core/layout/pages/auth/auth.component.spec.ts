import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { AuthComponent } from './auth.component';
import { AUTH_LIMITS, AUTH_MESSAGES, AUTH_PATTERNS } from './consts/auth.const';
import { AuthService } from './services/auth.service';
import { GoogleIdentityService } from './services/google-identity.service';

describe('AuthService & Auth rules (connected to API)', () => {
  let apiMock: {
    loginUser: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    getUsers: ReturnType<typeof vi.fn>;
    requestGoogleCode: ReturnType<typeof vi.fn>;
    verifyGoogleCode: ReturnType<typeof vi.fn>;
    getGoogleOAuthConfig: ReturnType<typeof vi.fn>;
    loginWithGoogleOAuth: ReturnType<typeof vi.fn>;
    extractGoogleOAuthProfile: ReturnType<typeof vi.fn>;
    getBiometricDevices: ReturnType<typeof vi.fn>;
    verifyBiometricDevice: ReturnType<typeof vi.fn>;
    registerBiometricPattern: ReturnType<typeof vi.fn>;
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
      getGoogleOAuthConfig: vi.fn(),
      loginWithGoogleOAuth: vi.fn(),
      extractGoogleOAuthProfile: vi.fn(),
      getBiometricDevices: vi.fn(),
      verifyBiometricDevice: vi.fn(),
      registerBiometricPattern: vi.fn(),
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
    expect(missingEmail.banner.title).toBe(
      AUTH_MESSAGES.googleMissingEmailTitle,
    );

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
    const invalidCode = await service.verifyGoogleCode(
      'ana@gmail.com',
      '000000',
    );
    expect(invalidCode.ok).toBe(false);
    expect(invalidCode.banner.detail).toBe(
      'Código de verificación incorrecto.',
    );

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

  it('should load Google OAuth config and authenticate ID tokens (new, existing, error)', async () => {
    apiMock.getGoogleOAuthConfig.mockReturnValueOnce(
      of({ enabled: true, clientId: 'test-client.apps.googleusercontent.com' }),
    );
    const cfg = await service.getGoogleOAuthConfig();
    expect(cfg).toEqual({
      enabled: true,
      clientId: 'test-client.apps.googleusercontent.com',
    });

    apiMock.getGoogleOAuthConfig.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await expect(service.getGoogleOAuthConfig()).resolves.toEqual({
      enabled: false,
      clientId: null,
    });

    apiMock.loginWithGoogleOAuth.mockReturnValueOnce(
      of({
        isNewUser: true,
        user: {
          id: 'oauth-u1',
          full_name: 'Carlos Google',
          email: 'carlos.oauth@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'google',
          google_sub: 'sub-oauth-1',
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
      }),
    );
    const newAuth = await service.authenticateWithGoogleOAuth('id.token.new');
    expect(newAuth.ok).toBe(true);
    expect(newAuth.banner.detail).toContain('bienvenida');

    apiMock.loginWithGoogleOAuth.mockReturnValueOnce(
      of({
        isNewUser: false,
        user: {
          id: 'oauth-u1',
          full_name: 'Carlos Google',
          email: 'carlos.oauth@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'google',
          google_sub: 'sub-oauth-1',
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
      }),
    );
    const existingAuth =
      await service.authenticateWithGoogleOAuth('id.token.existing');
    expect(existingAuth.ok).toBe(true);
    expect(existingAuth.banner.title).toBe(AUTH_MESSAGES.googleSuccessTitle);

    apiMock.loginWithGoogleOAuth.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'El token de Google es inválido.' },
          }),
      ),
    );
    const failedAuth = await service.authenticateWithGoogleOAuth('bad.token');
    expect(failedAuth.ok).toBe(false);
    expect(failedAuth.banner.detail).toBe('El token de Google es inválido.');
  });

  it('should render Google Identity Services button when GIS global API is present', async () => {
    const initializeMock = vi.fn();
    const renderButtonMock = vi.fn();
    const doc = document.implementation.createHTMLDocument('auth-test');
    Object.defineProperty(doc, 'defaultView', {
      value: {
        google: {
          accounts: {
            id: {
              initialize: initializeMock,
              renderButton: renderButtonMock,
            },
          },
        },
      },
    });

    const gsiInjector = Injector.create({
      providers: [{ provide: DOCUMENT, useValue: doc }],
    });
    const gsi = runInInjectionContext(
      gsiInjector,
      () => new GoogleIdentityService(),
    );
    const host = doc.createElement('div');
    const onCredential = vi.fn();

    const rendered = await gsi.renderButton(
      host,
      'client.apps.googleusercontent.com',
      onCredential,
    );
    expect(rendered).toBe(true);
    expect(initializeMock).toHaveBeenCalledTimes(1);
    expect(renderButtonMock).toHaveBeenCalledWith(
      host,
      expect.objectContaining({ shape: 'pill', size: 'large' }),
    );

    const initConfig = initializeMock.mock.calls[0][0] as {
      callback: (res: { credential?: string }) => void;
    };
    initConfig.callback({ credential: 'gis.jwt.token' });
    expect(onCredential).toHaveBeenCalledWith('gis.jwt.token');

    const emptyRendered = await gsi.renderButton(host, '   ', onCredential);
    expect(emptyRendered).toBe(false);
  });

  it('should handle GoogleIdentityService script loading and missing head fallback', async () => {
    const emptyDoc = document.implementation.createHTMLDocument('no-gis');
    const gsiInjector = Injector.create({
      providers: [{ provide: DOCUMENT, useValue: emptyDoc }],
    });
    const gsi = runInInjectionContext(
      gsiInjector,
      () => new GoogleIdentityService(),
    );

    const loadPromise = gsi.loadScript();
    const injectedScript = emptyDoc.head.querySelector('script');
    expect(injectedScript).toBeTruthy();
    injectedScript?.dispatchEvent(new Event('error'));
    await expect(loadPromise).resolves.toBe(false);

    const existingDoc = document.implementation.createHTMLDocument('existing');
    const existingScript = existingDoc.createElement('script');
    existingScript.src = 'https://accounts.google.com/gsi/client';
    existingDoc.head.appendChild(existingScript);
    const existingInjector = Injector.create({
      providers: [{ provide: DOCUMENT, useValue: existingDoc }],
    });
    const gsiExisting = runInInjectionContext(
      existingInjector,
      () => new GoogleIdentityService(),
    );
    const existingLoad = gsiExisting.loadScript();
    existingScript.dispatchEvent(new Event('load'));
    await expect(existingLoad).resolves.toBe(false);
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

    const third = await service.handleBiometricAttempt(
      false,
      'bio@canchapp.co',
    );
    expect(third.ok).toBe(false);
    expect(service.isBiometricBlocked()).toBe(true);
    expect(third.banner.title).toBe(AUTH_MESSAGES.biometricBlockedTitle);

    const webAuthnLogin = service.completeBiometricUserLogin(
      {
        id: 'u-bio-ok',
        full_name: 'Player WebAuthn',
        email: 'bio@canchapp.co',
        password_hash: null,
        role: 'deportista',
        auth_provider: 'google',
        google_sub: 'sub-1',
        failed_login_attempts: 0,
        locked_until: null,
        created_at: '',
        updated_at: '',
      },
      'Windows Hello',
    );
    expect(webAuthnLogin.ok).toBe(true);
    expect(service.isBiometricBlocked()).toBe(false);
    expect(service.currentUser()?.email).toBe('bio@canchapp.co');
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

  it('extracts Google profile in AuthService without saving user and includes googleSub on register', async () => {
    apiMock.extractGoogleOAuthProfile.mockReturnValueOnce(
      of({
        sub: 'sub-reg-1',
        email: 'laura.gomez@gmail.com',
        fullName: 'Laura Gomez',
      }),
    );

    const okRes =
      await service.extractGoogleProfileForRegister('jwt.google.reg');
    expect(okRes.ok).toBe(true);
    expect(okRes.profile?.email).toBe('laura.gomez@gmail.com');
    expect(okRes.banner.title).toBe(AUTH_MESSAGES.googlePrefillSuccessTitle);
    expect(apiMock.createUser).not.toHaveBeenCalled();

    apiMock.extractGoogleOAuthProfile.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Token inválido' },
          }),
      ),
    );
    const errRes = await service.extractGoogleProfileForRegister('bad.jwt');
    expect(errRes.ok).toBe(false);
    expect(errRes.banner.detail).toBe('Token inválido');
  });

  it('prefills name/email from Google on register tab, keeps biometric field unvalidated, saves on submit, and redirects to login tab', async () => {
    vi.useRealTimers();
    const routerMock = { navigateByUrl: vi.fn() };
    const sessionMock = { login: vi.fn(), logout: vi.fn() };
    apiMock.getGoogleOAuthConfig.mockReturnValue(
      of({ enabled: false, clientId: null }),
    );
    apiMock.extractGoogleOAuthProfile.mockReturnValueOnce(
      of({
        sub: 'sub-prefill-99',
        email: 'nuevo.deportista@gmail.com',
        fullName: 'Nuevo Deportista',
      }),
    );

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: Router, useValue: routerMock },
        { provide: SessionService, useValue: sessionMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuthComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onTabChange('register');
    await component.handleGoogleOAuthCredential('jwt.register.prefill');

    expect(component.registerForm.controls.fullName.value).toBe(
      'Nuevo Deportista',
    );
    expect(component.registerForm.controls.email.value).toBe(
      'nuevo.deportista@gmail.com',
    );
    expect(component.activeTab()).toBe('register');
    expect(apiMock.loginWithGoogleOAuth).not.toHaveBeenCalled();
    expect(apiMock.createUser).not.toHaveBeenCalled();
    expect(routerMock.navigateByUrl).not.toHaveBeenCalled();

    component.registerForm.controls.password.setValue('ClaveSegura1');
    component.registerForm.controls.confirmPassword.setValue('ClaveSegura1');
    expect(component.registerForm.valid).toBe(true);

    component.openRegisterPatternModal();
    expect(component.patternModalMode()).toBe('register');
    expect(component.showBiometricOverlay()).toBe(true);

    component.onPatternSaved({ pattern: '1-2-5-8', dotsCount: 4 });
    expect(component.registerForm.controls.biometricData.value).toContain(
      '4 puntos',
    );
    expect(component.registerForm.valid).toBe(true);

    apiMock.requestGoogleCode.mockReturnValueOnce(
      of({
        sent: true,
        email: 'nuevo.deportista@gmail.com',
        expiresInMinutes: 10,
        message: 'Código enviado',
      }),
    );

    await component.onRegisterSubmit();

    expect(apiMock.requestGoogleCode).toHaveBeenCalledWith({
      email: 'nuevo.deportista@gmail.com',
      full_name: 'Nuevo Deportista',
      purpose: 'register',
    });
    expect(component.showGoogleOverlay()).toBe(true);
    expect(component.googleStep()).toBe('code');
    expect(component.googleOtpMode()).toBe('register-form');
    expect(apiMock.verifyGoogleCode).not.toHaveBeenCalled();

    apiMock.verifyGoogleCode.mockReturnValueOnce(
      of({
        isNewUser: true,
        user: {
          id: 'created-user-1',
          full_name: 'Nuevo Deportista',
          email: 'nuevo.deportista@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'email',
          google_sub: 'sub-prefill-99',
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
      }),
    );
    apiMock.registerBiometricPattern.mockReturnValueOnce(
      of({
        id: 'pat-1',
        user_id: 'created-user-1',
        deviceName: 'Patrón de puntos 3x3',
        dotsCount: 4,
        enabled: true,
        message: 'Patrón biométrico guardado correctamente.',
      }),
    );

    component.googleCodeControl.setValue('654321');
    await component.onVerifyGoogleCode();

    expect(apiMock.verifyGoogleCode).toHaveBeenCalledWith({
      email: 'nuevo.deportista@gmail.com',
      code: '654321',
      full_name: 'Nuevo Deportista',
      purpose: 'register',
      password: 'ClaveSegura1',
      role: 'deportista',
      google_sub: 'sub-prefill-99',
    });
    expect(apiMock.registerBiometricPattern).toHaveBeenCalledWith({
      user_id: 'created-user-1',
      pattern: '1-2-5-8',
    });
    expect(component.showGoogleOverlay()).toBe(false);
    expect(component.activeTab()).toBe('login');
    expect(component.loginForm.controls.email.value).toBe(
      'nuevo.deportista@gmail.com',
    );
    expect(component.banner()?.title).toBe(AUTH_MESSAGES.registerSuccessTitle);
    expect(sessionMock.login).not.toHaveBeenCalled();
    expect(routerMock.navigateByUrl).not.toHaveBeenCalled();
  });

  it('exercises remaining AuthComponent login, overlays, modals, and banner handlers', async () => {
    vi.useRealTimers();
    const routerMock = { navigateByUrl: vi.fn() };
    const sessionMock = { login: vi.fn(), logout: vi.fn() };
    const sampleUser = {
      id: 'u-auth-1',
      full_name: 'Carlos Player',
      email: 'carlos@canchapp.co',
      password_hash: null,
      role: 'deportista',
      auth_provider: 'email',
      google_sub: null,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: '',
      updated_at: '',
    };

    apiMock.getGoogleOAuthConfig.mockReturnValue(
      of({ enabled: false, clientId: null }),
    );
    apiMock.loginUser.mockReturnValue(of(sampleUser));
    apiMock.requestGoogleCode.mockReturnValue(
      of({
        sent: true,
        email: 'carlos@canchapp.co',
        expiresInMinutes: 10,
        message: 'Enviado',
      }),
    );
    apiMock.verifyGoogleCode.mockReturnValue(
      of({ user: sampleUser, isNewUser: false }),
    );
    apiMock.loginWithGoogleOAuth.mockReturnValue(
      of({ user: sampleUser, isNewUser: false }),
    );
    apiMock.getUsers.mockReturnValue(of([sampleUser]));
    apiMock.verifyBiometricDevice.mockReturnValue(
      of({ id: 'd-1', enabled: true, failed_attempts: 0 }),
    );

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: Router, useValue: routerMock },
        { provide: SessionService, useValue: sessionMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuthComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onShowValidationsDemo();
    expect(component.showValidationsDemo()).toBe(true);
    await component.onRegisterSubmit();
    expect(component.showRequiredBanner()).toBe(true);

    await component.onLoginSubmit();
    component.loginForm.controls.email.setValue('carlos@canchapp.co');
    component.loginForm.controls.password.setValue('Clave1234');
    await component.onLoginSubmit();
    expect(sessionMock.login).toHaveBeenCalled();
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/explorar', {
      replaceUrl: true,
    });

    component.onSimulateError();
    expect(component.banner()?.type).toBe('error');
    component.dismissBanner();
    expect(component.banner()).toBeNull();

    component.onGuestExplore();
    expect(sessionMock.logout).toHaveBeenCalled();

    component.goToRecovery();
    expect(component.showRecoveryOverlay()).toBe(true);
    component.closeRecoveryOverlay();
    expect(component.showRecoveryOverlay()).toBe(false);

    component.openBiometricOverlay();
    expect(component.patternModalMode()).toBe('login');
    expect(component.showBiometricOverlay()).toBe(true);
    component.onBiometricAuthenticated({
      user: sampleUser as never,
      deviceName: 'Windows Hello',
    });
    component.onBiometricFallbackToEmail('carlos@canchapp.co');
    expect(component.showGoogleOverlay()).toBe(true);

    component.resetGoogleStepToEmail();
    component.googleEmailControl.reset('');
    await component.onRequestGoogleCode();

    apiMock.requestGoogleCode.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { message: 'Debes registrarte primero' },
          }),
      ),
    );
    component.googleEmailControl.setValue('no.existe@gmail.com');
    await component.onRequestGoogleCode();
    expect(component.googleStep()).toBe('email');
    expect(component.googleBanner()?.title).toBe(
      AUTH_MESSAGES.googleNotRegisteredTitle,
    );

    component.googleEmailControl.setValue('carlos@canchapp.co');
    await component.onRequestGoogleCode();
    expect(component.googleStep()).toBe('code');

    await component.onVerifyGoogleCode();
    component.googleCodeControl.setValue('123456');
    await component.onVerifyGoogleCode();
    expect(component.showGoogleOverlay()).toBe(false);

    component.onTabChange('register');
    component.registerForm.controls.fullName.setValue('Laura Gómez');
    component.registerForm.controls.email.setValue('laura.smtp@gmail.com');
    component.openGoogleOverlay();
    expect(component.googleEmailControl.value).toBe('laura.smtp@gmail.com');
    expect(component.googleNameControl.value).toBe('Laura Gómez');
    component.closeGoogleOverlay();

    component.onTabChange('login');
    await component.handleGoogleOAuthCredential('jwt.login.flow');
    expect(apiMock.loginWithGoogleOAuth).toHaveBeenCalledWith({
      credential: 'jwt.login.flow',
    });

    component.openModal('recovery');
    component.onModalVisibilityChange(false);
    await component.onModalConfirm();
    component.openModal('google');
    await component.onModalCancel();
    component.closeOverlays();
    expect(component.showBiometricOverlay()).toBe(false);
  });

  it('intercepts DOM submit events via FormGroup on SMTP request and verify modals without full page reload', async () => {
    vi.useRealTimers();
    const routerMock = { navigateByUrl: vi.fn() };
    const sessionMock = { login: vi.fn(), logout: vi.fn() };
    const verifiedUser = {
      id: 'u-dom-1',
      full_name: 'Carlos Dom',
      email: 'carlos@canchapp.co',
      password_hash: null,
      role: 'deportista' as const,
      auth_provider: 'email' as const,
      google_sub: null,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: '',
      updated_at: '',
    };

    apiMock.getGoogleOAuthConfig.mockReturnValue(
      of({ enabled: false, clientId: null }),
    );
    apiMock.requestGoogleCode.mockReturnValue(
      of({
        sent: true,
        email: 'carlos@canchapp.co',
        expiresInMinutes: 10,
        message: 'Código enviado',
      }),
    );
    apiMock.verifyGoogleCode.mockReturnValue(
      of({ user: verifiedUser, isNewUser: false }),
    );

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: Router, useValue: routerMock },
        { provide: SessionService, useValue: sessionMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuthComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.openGoogleOverlay();
    component.googleEmailControl.setValue('carlos@canchapp.co');
    fixture.detectChanges();

    const requestForm = (fixture.nativeElement as HTMLElement).querySelector(
      '.google-otp-card form',
    ) as HTMLFormElement | null;
    expect(requestForm).not.toBeNull();

    const submitRequestEvent = new Event('submit', {
      bubbles: true,
      cancelable: true,
    });
    requestForm?.dispatchEvent(submitRequestEvent);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(submitRequestEvent.defaultPrevented).toBe(true);
    expect(apiMock.requestGoogleCode).toHaveBeenCalledWith({
      email: 'carlos@canchapp.co',
      full_name: undefined,
      purpose: 'login',
    });
    expect(component.googleStep()).toBe('code');

    component.googleCodeControl.setValue('654321');
    fixture.detectChanges();

    const verifyForm = (fixture.nativeElement as HTMLElement).querySelector(
      '.google-otp-card form',
    ) as HTMLFormElement | null;
    expect(verifyForm).not.toBeNull();

    const submitVerifyEvent = new Event('submit', {
      bubbles: true,
      cancelable: true,
    });
    verifyForm?.dispatchEvent(submitVerifyEvent);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(submitVerifyEvent.defaultPrevented).toBe(true);
    expect(apiMock.verifyGoogleCode).toHaveBeenCalledWith({
      email: 'carlos@canchapp.co',
      code: '654321',
      full_name: undefined,
      purpose: 'login',
    });
    expect(component.showGoogleOverlay()).toBe(false);
    expect(sessionMock.login).toHaveBeenCalled();
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/explorar', {
      replaceUrl: true,
    });
  });
});
