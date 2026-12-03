import { computed, Injectable, signal } from '@angular/core';

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: 'deportista' | 'admin';
}

const SESSION_STORAGE_KEY = 'canchapp_session';

/**
 * Estado global de sesión autenticada compartido entre módulos.
 * Controla la visibilidad de controles exclusivos para usuario/administrador logeado.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly currentUser = signal<SessionUser | null>(this.readStoredSession());

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  login(user: SessionUser): void {
    const clean: SessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
    this.currentUser.set(clean);
    this.writeStoredSession(clean);
  }

  logout(): void {
    this.currentUser.set(null);
    this.writeStoredSession(null);
  }

  private readStoredSession(): SessionUser | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<SessionUser>;
      if (
        typeof parsed.id === 'string' &&
        typeof parsed.email === 'string' &&
        typeof parsed.fullName === 'string' &&
        (parsed.role === 'deportista' || parsed.role === 'admin')
      ) {
        return parsed as SessionUser;
      }
      return null;
    } catch {
      return null;
    }
  }

  private writeStoredSession(user: SessionUser | null): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      if (user) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or sandbox errors
    }
  }
}
