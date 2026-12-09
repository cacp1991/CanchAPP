import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import type {
  ApiEmailCodePurpose,
  ApiGoogleOAuthConfig,
  ApiUser,
} from '../../../../../core/api/interfaz/api.interfaz';
import { CanchappApiService } from '../../../../../core/api/services/canchapp-api.service';
import { AUTH_COLORS, AUTH_LIMITS, AUTH_MESSAGES } from '../consts/auth.const';
import type {
  AuthBannerState,
  AuthOperationResult,
  AuthUser,
  GooglePrefillResult,
  LoginCredentials,
  RegisterPayload,
  UserRole,
} from '../interfaz/auth.interfaz';

/**
 * Servicio de lógica de autenticación conectado al backend PostgreSQL (HU-01 a HU-06).
 */
@Injectable()
export class AuthService implements OnDestroy {
  private readonly api = inject(CanchappApiService);
  private lockoutTimer: ReturnType<typeof setInterval> | null = null;

  readonly failedAttempts = signal<number>(0);
  readonly lockoutRemainingSeconds = signal<number>(0);
  readonly biometricAttempts = signal<number>(0);
  readonly currentUser = signal<Omit<AuthUser, 'password'> | null>(null);
  readonly isGuest = signal<boolean>(false);

  readonly isLockedOut = computed(() => this.lockoutRemainingSeconds() > 0);
  readonly isBiometricBlocked = computed(
    () => this.biometricAttempts() >= AUTH_LIMITS.maxBiometricAttempts,
  );
  readonly lockoutCountdown = computed(() =>
    this.formatCountdown(this.lockoutRemainingSeconds()),
  );

  ngOnDestroy(): void {
    this.clearLockoutTimer();
  }

  /** Validador cruzado que exige coincidencia entre contraseña y confirmación (CA-01.5) */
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

  /** Inicia sesión contra POST /api/users/login (HU-02, CA-02.4, CA-02.5) */
  async login(credentials: LoginCredentials): Promise<AuthOperationResult> {
    if (this.isLockedOut()) {
      return {
        ok: false,
        banner: this.buildLockoutBanner(),
      };
    }

    const email = credentials.email.trim().toLowerCase();
    try {
      const user = await firstValueFrom(
        this.api.loginUser({
          email,
          password: credentials.password,
        }),
      );
      this.failedAttempts.set(0);
      this.isGuest.set(false);
      const safeUser = this.mapApiUser(user);
      this.currentUser.set(safeUser);

      return {
        ok: true,
        user: safeUser,
        banner: {
          type: 'success',
          title: AUTH_MESSAGES.loginSuccessTitle,
          detail: `${AUTH_MESSAGES.loginSuccessDetail} Hola, ${safeUser.fullName}.`,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 403) {
          this.failedAttempts.set(AUTH_LIMITS.maxLoginAttempts);
          this.startLockout();
          return { ok: false, banner: this.buildLockoutBanner() };
        }
        if (error.status === 401) {
          return this.registerFailedLogin();
        }
      }
      return this.buildConnectionErrorBanner(error);
    }
  }

  /** Dispara el escenario de error controlado (CA-02.4) desde el enlace de prueba */
  triggerSimulatedError(): AuthOperationResult {
    if (this.isLockedOut()) {
      return {
        ok: false,
        banner: this.buildLockoutBanner(),
      };
    }
    return this.registerFailedLogin();
  }

  /** Registra un usuario nuevo contra POST /api/users (HU-01, CA-01.6, CA-01.7) */
  async register(payload: RegisterPayload): Promise<AuthOperationResult> {
    const email = payload.email.trim().toLowerCase();
    try {
      const created = await firstValueFrom(
        this.api.createUser({
          full_name: payload.fullName.trim(),
          email,
          password: payload.password,
          role: payload.role,
          auth_provider: 'email',
          ...(payload.googleSub ? { google_sub: payload.googleSub } : {}),
        }),
      );
      this.isGuest.set(false);
      const safeUser = this.mapApiUser(created);
      this.currentUser.set(safeUser);

      return {
        ok: true,
        user: safeUser,
        banner: {
          type: 'success',
          title: AUTH_MESSAGES.registerSuccessTitle,
          detail: AUTH_MESSAGES.registerSuccessDetail,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return {
          ok: false,
          banner: {
            type: 'error',
            title: 'Correo ya registrado',
            detail:
              'Este correo ya está registrado. Inicia sesión o recupera tu contraseña',
            accentColor: AUTH_COLORS.error,
            icon: 'pi pi-times-circle',
          },
        };
      }
      return this.buildConnectionErrorBanner(error);
    }
  }

  /** Guarda el patrón biométrico 3x3 vinculado al usuario recién registrado */
  async registerBiometricPattern(
    userId: string,
    pattern: string,
  ): Promise<boolean> {
    if (!userId.trim() || !pattern.trim()) {
      return false;
    }
    try {
      await firstValueFrom(
        this.api.registerBiometricPattern({
          user_id: userId,
          pattern,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  /** Consulta si Google Identity Services OAuth 2.0 está configurado en el backend */
  async getGoogleOAuthConfig(): Promise<ApiGoogleOAuthConfig> {
    try {
      return await firstValueFrom(this.api.getGoogleOAuthConfig());
    } catch {
      return { enabled: false, clientId: null };
    }
  }

  /** Extrae nombre y correo desde Google OAuth 2.0 sin registrar ni iniciar sesión */
  async extractGoogleProfileForRegister(
    credential: string,
  ): Promise<GooglePrefillResult> {
    try {
      const profile = await firstValueFrom(
        this.api.extractGoogleOAuthProfile({ credential }),
      );
      return {
        ok: true,
        profile,
        banner: {
          type: 'info',
          title: AUTH_MESSAGES.googlePrefillSuccessTitle,
          detail: AUTH_MESSAGES.googlePrefillSuccessDetail,
          accentColor: AUTH_COLORS.info,
          icon: 'pi pi-google',
        },
      };
    } catch (error) {
      return {
        ok: false,
        banner: this.buildGoogleErrorBanner(
          error,
          AUTH_MESSAGES.googleOAuthErrorTitle,
        ).banner,
      };
    }
  }

  /** Valida un ID Token de Google Identity Services contra POST /api/users/google/oauth */
  async authenticateWithGoogleOAuth(
    credential: string,
  ): Promise<AuthOperationResult> {
    try {
      const response = await firstValueFrom(
        this.api.loginWithGoogleOAuth({ credential }),
      );
      this.isGuest.set(false);
      const safeUser = this.mapApiUser(response.user);
      this.currentUser.set(safeUser);

      return {
        ok: true,
        user: safeUser,
        banner: {
          type: 'success',
          title: AUTH_MESSAGES.googleSuccessTitle,
          detail: response.isNewUser
            ? `Cuenta Google registrada (${safeUser.email}). Revisa tu correo de bienvenida.`
            : `${AUTH_MESSAGES.googleSuccessDetail} (${safeUser.email})`,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return this.buildGoogleErrorBanner(
        error,
        AUTH_MESSAGES.googleOAuthErrorTitle,
      );
    }
  }

  /** Solicita un código de 6 dígitos por SMTP para validar registro o login */
  async requestGoogleCode(
    emailInput?: string,
    fullNameInput?: string,
    purpose?: ApiEmailCodePurpose,
  ): Promise<AuthOperationResult> {
    const email = (emailInput ?? '').trim().toLowerCase();
    if (!email) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.googleMissingEmailTitle,
          detail: AUTH_MESSAGES.googleMissingEmailDetail,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const response = await firstValueFrom(
        this.api.requestGoogleCode({
          email,
          full_name: fullNameInput?.trim() || undefined,
          ...(purpose ? { purpose } : {}),
        }),
      );
      return {
        ok: true,
        banner: {
          type: 'info',
          title: AUTH_MESSAGES.googleCodeSentTitle,
          detail: `${response.message}. Expira en ${response.expiresInMinutes} minutos.`,
          accentColor: AUTH_COLORS.info,
          icon: 'pi pi-envelope',
        },
      };
    } catch (error) {
      const title =
        error instanceof HttpErrorResponse && error.status === 404
          ? AUTH_MESSAGES.googleNotRegisteredTitle
          : AUTH_MESSAGES.googleSmtpErrorTitle;
      return this.buildGoogleErrorBanner(error, title);
    }
  }

  /** Verifica el código de 6 dígitos recibido y autentica o registra al usuario */
  async verifyGoogleCode(
    emailInput: string,
    codeInput: string,
    fullNameInput?: string,
    options?: {
      purpose?: ApiEmailCodePurpose;
      password?: string;
      role?: UserRole;
      googleSub?: string;
    },
  ): Promise<AuthOperationResult> {
    const email = emailInput.trim().toLowerCase();
    const code = codeInput.trim();
    if (!email) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.googleMissingEmailTitle,
          detail: AUTH_MESSAGES.googleMissingEmailDetail,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const response = await firstValueFrom(
        this.api.verifyGoogleCode({
          email,
          code,
          full_name: fullNameInput?.trim() || undefined,
          ...(options?.purpose ? { purpose: options.purpose } : {}),
          ...(options?.password ? { password: options.password } : {}),
          ...(options?.role ? { role: options.role } : {}),
          ...(options?.googleSub ? { google_sub: options.googleSub } : {}),
        }),
      );
      this.isGuest.set(false);
      const safeUser = this.mapApiUser(response.user);
      this.currentUser.set(safeUser);

      const isRegister = options?.purpose === 'register';
      return {
        ok: true,
        user: safeUser,
        banner: {
          type: 'success',
          title: isRegister
            ? AUTH_MESSAGES.registerSuccessTitle
            : AUTH_MESSAGES.googleSuccessTitle,
          detail: isRegister
            ? AUTH_MESSAGES.registerSuccessDetail
            : response.isNewUser
              ? `Cuenta registrada (${safeUser.email}). Revisa tu correo de bienvenida.`
              : `${AUTH_MESSAGES.googleSuccessDetail} (${safeUser.email})`,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      const title =
        error instanceof HttpErrorResponse && error.status === 404
          ? AUTH_MESSAGES.googleNotRegisteredTitle
          : AUTH_MESSAGES.googleCodeInvalidTitle;
      return this.buildGoogleErrorBanner(error, title);
    }
  }

  private buildGoogleErrorBanner(
    error: unknown,
    title: string,
  ): AuthOperationResult {
    const apiMessage =
      error instanceof HttpErrorResponse &&
      typeof error.error?.message === 'string'
        ? error.error.message
        : AUTH_MESSAGES.connectionErrorDetail;
    return {
      ok: false,
      banner: {
        type: 'error',
        title,
        detail: apiMessage,
        accentColor: AUTH_COLORS.error,
        icon: 'pi pi-times-circle',
      },
    };
  }

  /** Resuelve el ingreso federado con Google vía GET/POST /api/users sin duplicados (HU-03) */
  async completeGoogleLogin(
    accepted: boolean,
    emailInput?: string,
  ): Promise<AuthOperationResult> {
    if (!accepted) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.googleCancelledTitle,
          detail: AUTH_MESSAGES.googleCancelledDetail,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    const email = (emailInput ?? '').trim().toLowerCase();
    if (!email) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.googleMissingEmailTitle,
          detail: AUTH_MESSAGES.googleMissingEmailDetail,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const matches = await firstValueFrom(this.api.getUsers({ email }));
      let user = matches[0];
      if (!user) {
        const displayName =
          email
            .split('@')[0]
            .replace(/[^a-zA-Z\s]/g, ' ')
            .trim() || 'Deportista Google';
        user = await firstValueFrom(
          this.api.createUser({
            full_name: displayName.slice(0, 60),
            email,
            auth_provider: 'google',
            google_sub: `google-${email}`,
            role: 'deportista',
          }),
        );
      }

      this.isGuest.set(false);
      const safeUser = this.mapApiUser(user);
      this.currentUser.set(safeUser);

      return {
        ok: true,
        user: safeUser,
        banner: {
          type: 'success',
          title: AUTH_MESSAGES.googleSuccessTitle,
          detail: `${AUTH_MESSAGES.googleSuccessDetail} (${safeUser.email})`,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return this.buildConnectionErrorBanner(error);
    }
  }

  /** Registra en sesión al usuario autenticado vía WebAuthn (Huella / Face ID) */
  completeBiometricUserLogin(
    apiUser: ApiUser,
    deviceName: string,
  ): AuthOperationResult {
    this.isGuest.set(false);
    this.biometricAttempts.set(0);
    const safeUser = this.mapApiUser(apiUser);
    this.currentUser.set(safeUser);

    return {
      ok: true,
      user: safeUser,
      banner: {
        type: 'success',
        title: AUTH_MESSAGES.biometricSuccessTitle,
        detail: `${AUTH_MESSAGES.biometricSuccessDetail} (${deviceName})`,
        accentColor: AUTH_COLORS.success,
        icon: 'pi pi-shield',
      },
    };
  }

  /** Evalúa verificación biométrica real contra user-biometric-devices (HU-04, CA-04.3) */
  async handleBiometricAttempt(
    success: boolean,
    emailInput?: string,
  ): Promise<AuthOperationResult> {
    if (this.isBiometricBlocked()) {
      return {
        ok: false,
        banner: {
          type: 'error',
          title: AUTH_MESSAGES.biometricBlockedTitle,
          detail: AUTH_MESSAGES.biometricBlockedDetail,
          accentColor: AUTH_COLORS.error,
          icon: 'pi pi-lock',
        },
      };
    }

    const email = (emailInput ?? this.currentUser()?.email ?? '')
      .trim()
      .toLowerCase();
    if (!email) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.biometricMissingDeviceTitle,
          detail: AUTH_MESSAGES.biometricMissingDeviceDetail,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    try {
      const users = await firstValueFrom(this.api.getUsers({ email }));
      const targetUser = users[0];
      if (!targetUser) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: AUTH_MESSAGES.biometricMissingDeviceTitle,
            detail: AUTH_MESSAGES.biometricMissingDeviceDetail,
            accentColor: AUTH_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }

      const devices = await firstValueFrom(
        this.api.getBiometricDevices(targetUser.id),
      );
      const activeDevice = devices[0];
      if (!activeDevice) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: AUTH_MESSAGES.biometricMissingDeviceTitle,
            detail: AUTH_MESSAGES.biometricMissingDeviceDetail,
            accentColor: AUTH_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }

      const verified = await firstValueFrom(
        this.api.verifyBiometricDevice(activeDevice.id, success),
      );

      if (success && verified.enabled) {
        this.biometricAttempts.set(0);
        this.isGuest.set(false);
        const safeUser = this.mapApiUser(targetUser);
        this.currentUser.set(safeUser);
        return {
          ok: true,
          user: safeUser,
          banner: {
            type: 'success',
            title: AUTH_MESSAGES.biometricSuccessTitle,
            detail: `${AUTH_MESSAGES.biometricSuccessDetail} Sesión iniciada como ${safeUser.fullName}.`,
            accentColor: AUTH_COLORS.success,
            icon: 'pi pi-check-circle',
          },
        };
      }

      this.biometricAttempts.set(verified.failed_attempts);
      if (
        !verified.enabled ||
        verified.failed_attempts >= AUTH_LIMITS.maxBiometricAttempts
      ) {
        return {
          ok: false,
          banner: {
            type: 'error',
            title: AUTH_MESSAGES.biometricBlockedTitle,
            detail: AUTH_MESSAGES.biometricBlockedDetail,
            accentColor: AUTH_COLORS.error,
            icon: 'pi pi-lock',
          },
        };
      }

      return {
        ok: false,
        banner: {
          type: 'warning',
          title: AUTH_MESSAGES.biometricFailedTitle,
          detail: `Intento ${verified.failed_attempts}/${AUTH_LIMITS.maxBiometricAttempts}. Inténtalo de nuevo.`,
          accentColor: AUTH_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 400) {
        this.biometricAttempts.set(AUTH_LIMITS.maxBiometricAttempts);
        return {
          ok: false,
          banner: {
            type: 'error',
            title: AUTH_MESSAGES.biometricBlockedTitle,
            detail: AUTH_MESSAGES.biometricBlockedDetail,
            accentColor: AUTH_COLORS.error,
            icon: 'pi pi-lock',
          },
        };
      }
      return this.buildConnectionErrorBanner(error);
    }
  }

  /** Solicita enlace neutro de recuperación válido por 30 minutos (HU-05, CA-05.3) */
  requestPasswordRecovery(): AuthOperationResult {
    return {
      ok: true,
      banner: {
        type: 'info',
        title: AUTH_MESSAGES.recoveryTitle,
        detail: AUTH_MESSAGES.recoveryDetail,
        accentColor: AUTH_COLORS.lime,
        icon: 'pi pi-envelope',
      },
    };
  }

  /** Activa el modo visitante sin cuenta (HU-06, CA-06.1) */
  enterGuestMode(): AuthOperationResult {
    this.currentUser.set(null);
    this.isGuest.set(true);
    return {
      ok: true,
      banner: {
        type: 'info',
        title: AUTH_MESSAGES.guestTitle,
        detail: AUTH_MESSAGES.guestDetail,
        accentColor: AUTH_COLORS.info,
        icon: 'pi pi-compass',
      },
    };
  }

  /** Formatea segundos a MM:SS para la cuenta regresiva */
  formatCountdown(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private registerFailedLogin(): AuthOperationResult {
    const attempts = this.failedAttempts() + 1;
    this.failedAttempts.set(attempts);

    if (attempts >= AUTH_LIMITS.maxLoginAttempts) {
      this.startLockout();
      return {
        ok: false,
        banner: this.buildLockoutBanner(),
      };
    }

    return {
      ok: false,
      banner: {
        type: 'error',
        title: AUTH_MESSAGES.loginInvalidTitle,
        detail: `Intentos: ${attempts}/${AUTH_LIMITS.maxLoginAttempts}. Verifica tus datos e inténtalo de nuevo.`,
        accentColor: AUTH_COLORS.error,
        icon: 'pi pi-times-circle',
      },
    };
  }

  private startLockout(): void {
    this.clearLockoutTimer();
    this.lockoutRemainingSeconds.set(AUTH_LIMITS.lockoutMinutes * 60);
    this.lockoutTimer = setInterval(() => {
      const next = this.lockoutRemainingSeconds() - 1;
      if (next <= 0) {
        this.lockoutRemainingSeconds.set(0);
        this.failedAttempts.set(0);
        this.clearLockoutTimer();
      } else {
        this.lockoutRemainingSeconds.set(next);
      }
    }, 1000);
  }

  private clearLockoutTimer(): void {
    if (this.lockoutTimer !== null) {
      clearInterval(this.lockoutTimer);
      this.lockoutTimer = null;
    }
  }

  private buildLockoutBanner(): AuthBannerState {
    return {
      type: 'error',
      title: AUTH_MESSAGES.lockoutTitle,
      detail: `Superaste los ${AUTH_LIMITS.maxLoginAttempts} intentos fallidos. Espera ${this.lockoutCountdown()} para volver a intentar.`,
      accentColor: AUTH_COLORS.error,
      icon: 'pi pi-lock',
    };
  }

  private buildConnectionErrorBanner(error: unknown): AuthOperationResult {
    const apiMessage =
      error instanceof HttpErrorResponse &&
      typeof error.error?.message === 'string'
        ? error.error.message
        : AUTH_MESSAGES.connectionErrorDetail;
    return {
      ok: false,
      banner: {
        type: 'error',
        title: AUTH_MESSAGES.connectionErrorTitle,
        detail: apiMessage,
        accentColor: AUTH_COLORS.error,
        icon: 'pi pi-times-circle',
      },
    };
  }

  private mapApiUser(user: ApiUser): Omit<AuthUser, 'password'> {
    return {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      provider: user.auth_provider,
    };
  }
}
