import {
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { GpsPermissionService } from './core/auth/gps-permission.service';
import { SessionService } from './core/auth/session.service';
import { STARTUP_CONFIG } from './core/config/consts/startup.const';
import { StartupService } from './core/config/services/startup.service';
import { AppGpsPermissionModal } from './shared/components/app-gps-permission-modal/app-gps-permission-modal.component';
import { AppLoadingScreen } from './shared/components/app-loading-screen/app-loading-screen.component';

@Component({
  imports: [RouterModule, AppLoadingScreen, AppGpsPermissionModal],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly startup = inject(StartupService);
  private readonly router = inject(Router);
  protected readonly session = inject(SessionService);
  protected readonly gps = inject(GpsPermissionService);

  protected readonly booting = signal(false);
  protected readonly backendReady = signal(false);
  protected readonly startupFinished = signal(false);

  protected readonly showGpsGate = computed(
    () =>
      !this.booting() &&
      this.session.isAuthenticated() &&
      !this.gps.isGranted(),
  );

  private loaderDelayTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loaderDelayTimer = setTimeout(() => {
      this.loaderDelayTimer = null;
      if (!this.startupFinished()) {
        this.booting.set(true);
      }
    }, STARTUP_CONFIG.showLoaderDelayMs);

    effect(() => {
      if (this.startup.isSlowStart?.() && !this.startupFinished()) {
        this.clearLoaderTimer();
        this.booting.set(true);
      }
    });

    effect(() => {
      if (this.session.isAuthenticated()) {
        void this.gps.checkInitialPermission();
      } else {
        this.gps.reset();
      }
    });

    void this.startup.whenReady().then(
      (ready) => {
        this.clearLoaderTimer();
        this.backendReady.set(ready);
        this.startupFinished.set(true);
      },
      () => {
        this.clearLoaderTimer();
        this.backendReady.set(false);
        this.startupFinished.set(true);
      },
    );
  }

  ngOnDestroy(): void {
    this.clearLoaderTimer();
  }

  protected onLoadingDismissed(): void {
    this.booting.set(false);
  }

  protected onRequestGpsPermission(): void {
    void this.gps.requestPermission();
  }

  protected onGpsLogout(): void {
    this.session.logout();
    this.gps.reset();
    void this.router.navigateByUrl('/auth', { replaceUrl: true });
  }

  private clearLoaderTimer(): void {
    if (this.loaderDelayTimer !== null) {
      clearTimeout(this.loaderDelayTimer);
      this.loaderDelayTimer = null;
    }
  }
}
