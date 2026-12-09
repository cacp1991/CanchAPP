import { computed, Injectable, signal } from '@angular/core';

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: 'deportista' | 'admin';
}

const SESSION_STORAGE_KEY = 'canchapp_session';
const SESSION_ACTIVITY_STORAGE_KEY = 'canchapp_session_last_activity';
export const SESSION_INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const ACTIVITY_STORAGE_THROTTLE_MS = 5000;

/**
 * Estado global de sesión autenticada compartido entre módulos.
 * Controla la visibilidad de controles exclusivos para usuario/administrador logeado
 * y cierra la sesión automáticamente tras 15 minutos sin actividad.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private lastActivityAt = this.readLastActivity() ?? Date.now();
  private lastStoredActivityAt = 0;
  private inactivityTimer: ReturnType<typeof setTimeout> | null = null;
  private onSessionExpired: (() => void) | null = null;

  readonly currentUser = signal<SessionUser | null>(this.readStoredSession());

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  constructor() {
    if (this.currentUser() !== null) {
      this.scheduleInactivityTimer(SESSION_INACTIVITY_TIMEOUT_MS);
    }
  }

  setOnSessionExpired(handler: (() => void) | null): void {
    this.onSessionExpired = handler;
  }

  login(user: SessionUser): void {
    const clean: SessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
    const now = Date.now();
    this.lastActivityAt = now;
    this.currentUser.set(clean);
    this.writeStoredSession(clean);
    this.writeLastActivity(now, true);
    this.scheduleInactivityTimer(SESSION_INACTIVITY_TIMEOUT_MS);
  }

  logout(): void {
    this.clearInactivityTimer();
    this.currentUser.set(null);
    this.writeStoredSession(null);
    this.writeLastActivity(null, true);
  }

  recordActivity(now: number = Date.now()): void {
    if (!this.isAuthenticated()) {
      return;
    }
    if (now - this.lastActivityAt >= SESSION_INACTIVITY_TIMEOUT_MS) {
      this.expireSession();
      return;
    }
    this.lastActivityAt = now;
    this.writeLastActivity(now, false);
    this.scheduleInactivityTimer(SESSION_INACTIVITY_TIMEOUT_MS);
  }

  checkInactivity(now: number = Date.now()): boolean {
    if (!this.isAuthenticated()) {
      return false;
    }
    const elapsed = now - this.lastActivityAt;
    if (elapsed >= SESSION_INACTIVITY_TIMEOUT_MS) {
      this.expireSession();
      return true;
    }
    this.scheduleInactivityTimer(SESSION_INACTIVITY_TIMEOUT_MS - elapsed);
    return false;
  }

  private expireSession(): void {
    this.logout();
    this.onSessionExpired?.();
  }

  private scheduleInactivityTimer(delayMs: number): void {
    this.clearInactivityTimer();
    if (typeof setTimeout === 'undefined') {
      return;
    }
    const safeDelay = Math.max(0, delayMs);
    this.inactivityTimer = setTimeout(() => {
      this.expireSession();
    }, safeDelay);
  }

  private clearInactivityTimer(): void {
    if (this.inactivityTimer !== null) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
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
      const lastActivity = this.readLastActivity();
      if (
        lastActivity !== null &&
        Date.now() - lastActivity >= SESSION_INACTIVITY_TIMEOUT_MS
      ) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(SESSION_ACTIVITY_STORAGE_KEY);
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

  private readLastActivity(): number | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }
    try {
      const raw = sessionStorage.getItem(SESSION_ACTIVITY_STORAGE_KEY);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  private writeLastActivity(timestamp: number | null, force: boolean): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      if (timestamp === null) {
        sessionStorage.removeItem(SESSION_ACTIVITY_STORAGE_KEY);
        this.lastStoredActivityAt = 0;
        return;
      }
      if (
        !force &&
        timestamp - this.lastStoredActivityAt < ACTIVITY_STORAGE_THROTTLE_MS
      ) {
        return;
      }
      sessionStorage.setItem(SESSION_ACTIVITY_STORAGE_KEY, String(timestamp));
      this.lastStoredActivityAt = timestamp;
    } catch {
      // Ignore storage quota or sandbox errors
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
