import { computed, Injectable, signal } from '@angular/core';
import {
  AuthResult,
  RegisteredAccount,
  UserProfile,
  UserRole,
} from '../models';

const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const INITIAL_ACCOUNTS: RegisteredAccount[] = [
  {
    id: 'usr-1',
    fullName: 'Cristian Calderón',
    email: 'cristian.calderon@ibero.edu.co',
    password: 'CanchApp123',
    role: 'deportista',
    provider: 'email',
  },
  {
    id: 'usr-admin',
    fullName: 'Administrador Zona T',
    email: 'admin@canchapp.co',
    password: 'Admin1234',
    role: 'admin',
    provider: 'email',
  },
];

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly _accounts = signal<RegisteredAccount[]>(INITIAL_ACCOUNTS);
  private readonly _currentUser = signal<UserProfile | null>(null);
  private readonly _hasSignedInOnDevice = signal<boolean>(true);
  private readonly _biometricEnabled = signal<boolean>(true);
  private readonly _failedAttempts = signal<number>(0);
  private readonly _lockoutUntil = signal<number | null>(null);
  private readonly _guestPromptOpen = signal<boolean>(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly hasSignedInOnDevice = this._hasSignedInOnDevice.asReadonly();
  readonly biometricEnabled = this._biometricEnabled.asReadonly();
  readonly failedAttempts = this._failedAttempts.asReadonly();
  readonly lockoutUntil = this._lockoutUntil.asReadonly();
  readonly guestPromptOpen = this._guestPromptOpen.asReadonly();

  readonly isAuthenticated = computed(() => {
    const user = this._currentUser();
    return user !== null && user.role !== 'guest';
  });

  readonly isGuest = computed(() => this._currentUser()?.role === 'guest');
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');
  readonly canUseBiometrics = computed(
    () => this._hasSignedInOnDevice() && this._biometricEnabled(),
  );

  getLockoutRemainingMinutes(): number {
    const until = this._lockoutUntil();
    if (!until) {
      return 0;
    }
    const diff = until - Date.now();
    if (diff <= 0) {
      this._lockoutUntil.set(null);
      this._failedAttempts.set(0);
      return 0;
    }
    return Math.max(1, Math.ceil(diff / 60000));
  }

  register(fullName: string, email: string, password: string): AuthResult {
    const normalizedEmail = email.trim().toLowerCase();
    const exists = this._accounts().some(
      (acc) => acc.email.toLowerCase() === normalizedEmail,
    );
    if (exists) {
      return {
        ok: false,
        message:
          'Este correo ya está registrado. Inicia sesión o recupera tu contraseña',
      };
    }

    const newAccount: RegisteredAccount = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      role: 'deportista',
      provider: 'email',
    };
    this._accounts.update((list) => [...list, newAccount]);
    this._currentUser.set({
      id: newAccount.id,
      fullName: newAccount.fullName,
      email: newAccount.email,
      role: newAccount.role,
      provider: 'email',
    });
    this._hasSignedInOnDevice.set(true);
    this._failedAttempts.set(0);
    this._lockoutUntil.set(null);
    return {
      ok: true,
      message: '¡Cuenta creada con éxito!',
    };
  }

  login(email: string, password: string): AuthResult {
    const remainingMinutes = this.getLockoutRemainingMinutes();
    if (remainingMinutes > 0) {
      return {
        ok: false,
        locked: true,
        remainingMinutes,
        message: `Has superado ${MAX_FAILED_ATTEMPTS} intentos fallidos. Ingreso bloqueado por ${remainingMinutes} min.`,
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const match = this._accounts().find(
      (acc) =>
        acc.email.toLowerCase() === normalizedEmail &&
        acc.password === password,
    );

    if (!match) {
      const nextAttempts = this._failedAttempts() + 1;
      this._failedAttempts.set(nextAttempts);
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        this._lockoutUntil.set(Date.now() + LOCKOUT_DURATION_MS);
        return {
          ok: false,
          locked: true,
          remainingMinutes: 15,
          message:
            'Has superado 5 intentos fallidos. Tu ingreso quedó bloqueado durante 15 minutos.',
        };
      }
      return {
        ok: false,
        message: 'Correo o contraseña incorrectos',
      };
    }

    this._failedAttempts.set(0);
    this._lockoutUntil.set(null);
    this._hasSignedInOnDevice.set(true);
    this._currentUser.set({
      id: match.id,
      fullName: match.fullName,
      email: match.email,
      role: match.role,
      provider: 'email',
    });
    return {
      ok: true,
      message: 'Sesión iniciada correctamente',
    };
  }

  loginWithGoogle(fullName: string, email: string): AuthResult {
    const normalizedEmail = email.trim().toLowerCase();
    let account = this._accounts().find(
      (acc) => acc.email.toLowerCase() === normalizedEmail,
    );

    if (!account) {
      account = {
        id: `usr-g-${Date.now()}`,
        fullName: fullName.trim(),
        email: normalizedEmail,
        password: '',
        role: 'deportista',
        provider: 'google',
      };
      this._accounts.update((list) => [...list, account as RegisteredAccount]);
    }

    this._hasSignedInOnDevice.set(true);
    this._failedAttempts.set(0);
    this._lockoutUntil.set(null);
    this._currentUser.set({
      id: account.id,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
      provider: 'google',
    });

    return {
      ok: true,
      message: 'Ingreso con Google completado',
    };
  }

  loginWithBiometrics(): AuthResult {
    if (!this.canUseBiometrics()) {
      return {
        ok: false,
        message:
          'Activa la biometría desde tu perfil tras iniciar sesión en este dispositivo.',
      };
    }
    const primary = this._accounts()[0];
    this._failedAttempts.set(0);
    this._lockoutUntil.set(null);
    this._currentUser.set({
      id: primary.id,
      fullName: primary.fullName,
      email: primary.email,
      role: primary.role,
      provider: 'biometric',
    });
    return {
      ok: true,
      message: 'Acceso biométrico concedido',
    };
  }

  resetPassword(email: string, newPassword: string): void {
    const normalizedEmail = email.trim().toLowerCase();
    this._accounts.update((list) =>
      list.map((acc) =>
        acc.email.toLowerCase() === normalizedEmail
          ? { ...acc, password: newPassword }
          : acc,
      ),
    );
    this._failedAttempts.set(0);
    this._lockoutUntil.set(null);
  }

  enterAsGuest(): void {
    this._currentUser.set({
      id: 'guest',
      fullName: 'Visitante',
      email: 'visitante@canchapp.co',
      role: 'guest',
      provider: 'guest',
    });
  }

  requireAuthOrPrompt(): boolean {
    if (this.isAuthenticated()) {
      return true;
    }
    this._guestPromptOpen.set(true);
    return false;
  }

  closeGuestPrompt(): void {
    this._guestPromptOpen.set(false);
  }

  toggleBiometric(): void {
    this._biometricEnabled.update((value) => !value);
  }

  switchDemoRole(role: Exclude<UserRole, 'guest'>): void {
    const current = this._currentUser();
    if (!current || current.role === 'guest') {
      const target = this._accounts().find((acc) => acc.role === role);
      if (target) {
        this._currentUser.set({
          id: target.id,
          fullName: target.fullName,
          email: target.email,
          role: target.role,
          provider: 'email',
        });
      }
      return;
    }
    this._currentUser.set({
      ...current,
      role,
    });
  }

  logout(): void {
    this._currentUser.set(null);
    this._guestPromptOpen.set(false);
  }
}
