import { computed, Injectable, signal } from '@angular/core';

export type GpsPermissionStatus =
  | 'unknown'
  | 'checking'
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unsupported';

export interface GpsCoordinates {
  lat: number;
  lng: number;
}

const GPS_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 12000,
  maximumAge: 60000,
};

/**
 * Controla el estado global del permiso GPS tras iniciar sesión.
 * Bloquea el acceso a las funcionalidades autenticadas hasta que el usuario
 * otorgue permiso de ubicación en el navegador.
 */
@Injectable({ providedIn: 'root' })
export class GpsPermissionService {
  readonly status = signal<GpsPermissionStatus>('unknown');
  readonly coords = signal<GpsCoordinates | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly isGranted = computed(() => this.status() === 'granted');
  readonly isChecking = computed(() => this.status() === 'checking');

  private initialCheckPromise: Promise<GpsPermissionStatus> | null = null;

  async checkInitialPermission(): Promise<GpsPermissionStatus> {
    if (this.status() === 'granted') {
      return 'granted';
    }

    this.initialCheckPromise ??= this.runInitialPermissionCheck().finally(
      () => {
        this.initialCheckPromise = null;
      },
    );
    return this.initialCheckPromise;
  }

  private async runInitialPermissionCheck(): Promise<GpsPermissionStatus> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.status.set('unsupported');
      this.errorMessage.set(
        'Tu navegador no soporta geolocalización. Usa un navegador compatible con GPS para continuar.',
      );
      return 'unsupported';
    }

    if (typeof navigator.permissions?.query === 'function') {
      try {
        const perm = await navigator.permissions.query({
          name: 'geolocation' as PermissionName,
        });
        if (perm.state === 'granted') {
          // El navegador ya concedió el permiso: marcar como granted de inmediato
          // para evitar parpadeos del modal al recargar y obtener coords en segundo plano.
          this.status.set('granted');
          this.errorMessage.set(null);
          this.fetchCoordsSilently();
          return 'granted';
        }
        if (perm.state === 'denied') {
          this.status.set('denied');
          this.errorMessage.set(
            'El acceso al GPS está bloqueado en tu navegador. Habilítalo en los permisos del sitio y pulsa "Reintentar permiso GPS".',
          );
          return 'denied';
        }
      } catch {
        // Algunos navegadores (p. ej. Safari) no permiten consultar geolocation con Permissions API.
      }
    }

    this.status.set('prompt');
    this.errorMessage.set(null);
    return 'prompt';
  }

  private fetchCoordsSilently(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.coords.set({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        // Si falla la lectura puntual de posición estando ya concedido, no revertir el permiso.
      },
      GPS_OPTIONS,
    );
  }

  requestPermission(): Promise<GpsPermissionStatus> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.status.set('unsupported');
      this.errorMessage.set(
        'Tu navegador no soporta geolocalización. Usa un navegador compatible con GPS para continuar.',
      );
      return Promise.resolve('unsupported');
    }

    this.status.set('checking');
    this.errorMessage.set(null);

    return new Promise<GpsPermissionStatus>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.coords.set({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          this.status.set('granted');
          this.errorMessage.set(null);
          resolve('granted');
        },
        (error) => {
          const denied = error.code === 1;
          this.coords.set(null);
          this.status.set('denied');
          this.errorMessage.set(
            denied
              ? 'Debes permitir el acceso al GPS para usar CanchApp. Activa la ubicación en los permisos del navegador y vuelve a intentarlo.'
              : 'No pudimos obtener tu ubicación GPS en este momento. Verifica que tengas el GPS activado y pulsa "Reintentar permiso GPS".',
          );
          resolve('denied');
        },
        GPS_OPTIONS,
      );
    });
  }

  reset(): void {
    this.status.set('unknown');
    this.coords.set(null);
    this.errorMessage.set(null);
  }
}
