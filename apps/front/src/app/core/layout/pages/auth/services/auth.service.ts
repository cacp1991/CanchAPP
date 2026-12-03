import { computed, Injectable, OnDestroy, signal } from '@angular/core';
import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import {
  AUTH_COLORS,
  AUTH_DEMO_USERS,
  AUTH_LIMITS,
  AUTH_MESSAGES,
} from '../consts/auth.const';
import type {
  AuthBannerState,
  AuthOperationResult,
  AuthUser,
  LoginCredentials,
  RegisterPayload,
} from '../interfaz/auth.interfaz';

/**
 * Servicio de lógica de autenticación para la vista AuthComponent (HU-01 a HU-06).
 * Centraliza validadores, control de intentos, bloqueo temporal, biometría,
 * ingreso con Google, recuperación de contraseña y modo visitante.
 */
@Injectable()
export class AuthService implements OnDestroy {
  private readonly users = signal<AuthUser[]>(
    AUTH_DEMO_USERS.map((u) => ({ ...u })),
  );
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

  /** Validador que evita correos duplicados al registrarse (CA-01.6) */
  uniqueEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const normalized = String(control.value ?? '')
        .trim()
        .toLowerCase();
      if (!normalized) return null;
      const exists = this.users().some(
        (u) => u.email.toLowerCase() === normalized,
      );
      return exists ? { duplicateEmail: true } : null;
    };
  }

  /** Inicia sesión validando bloqueo y credenciales (HU-02, CA-02.4, CA-02.5) */
  login(credentials: LoginCredentials): AuthOperationResult {
    if (this.isLockedOut()) {
      return {
        ok: false,
        banner: this.buildLockoutBanner(),
      };
    }

    const email = credentials.email.trim().toLowerCase();
    const matched = this.users().find(
      (u) =>
        u.email.toLowerCase() === email && u.password === credentials.password,
    );

    if (!matched) {
      return this.registerFailedLogin();
    }

    this.failedAttempts.set(0);
    this.isGuest.set(false);
    const safeUser = this.toSafeUser(matched);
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

  /** Registra un usuario nuevo validando duplicado (HU-01, CA-01.6, CA-01.7) */
  register(payload: RegisterPayload): AuthOperationResult {
    const email = payload.email.trim().toLowerCase();
    const exists = this.users().some((u) => u.email.toLowerCase() === email);
    if (exists) {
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

    const created: AuthUser = {
      id: `user-${this.users().length + 1}`,
      fullName: payload.fullName.trim(),
      email,
      password: payload.password,
      role: payload.role,
      provider: 'email',
    };
    this.users.update((list) => [...list, created]);
    this.isGuest.set(false);
    const safeUser = this.toSafeUser(created);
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
  }

  /** Resuelve el flujo simulado con Google sin crear perfiles duplicados (HU-03) */
  completeGoogleLogin(accepted: boolean): AuthOperationResult {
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

    const googleEmail = 'deportista.google@gmail.com';
    let user = this.users().find((u) => u.email === googleEmail);
    if (!user) {
      user = {
        id: `google-${this.users().length + 1}`,
        fullName: 'Deportista Google',
        email: googleEmail,
        password: '',
        role: 'deportista',
        provider: 'google',
      };
      this.users.update((list) => [...list, user as AuthUser]);
    }

    this.isGuest.set(false);
    const safeUser = this.toSafeUser(user);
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
  }

  /** Evalúa un intento biométrico con límite de 3 fallos (HU-04, CA-04.3) */
  handleBiometricAttempt(success: boolean): AuthOperationResult {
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

    if (success) {
      this.biometricAttempts.set(0);
      this.isGuest.set(false);
      const demo = this.toSafeUser(this.users()[0]);
      this.currentUser.set(demo);
      return {
        ok: true,
        user: demo,
        banner: {
          type: 'success',
          title: AUTH_MESSAGES.biometricSuccessTitle,
          detail: `${AUTH_MESSAGES.biometricSuccessDetail} Sesión iniciada como ${demo.fullName}.`,
          accentColor: AUTH_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    }

    const nextAttempts = this.biometricAttempts() + 1;
    this.biometricAttempts.set(nextAttempts);

    if (nextAttempts >= AUTH_LIMITS.maxBiometricAttempts) {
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
        detail: `Intento ${nextAttempts}/${AUTH_LIMITS.maxBiometricAttempts}. Inténtalo de nuevo.`,
        accentColor: AUTH_COLORS.warning,
        icon: 'pi pi-exclamation-triangle',
      },
    };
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

  private toSafeUser(user: AuthUser): Omit<AuthUser, 'password'> {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      provider: user.provider,
    };
  }
}
