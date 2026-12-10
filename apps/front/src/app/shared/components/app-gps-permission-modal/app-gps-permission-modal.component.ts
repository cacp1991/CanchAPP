import { Component, computed, inject, input, output } from '@angular/core';
import type { GpsPermissionStatus } from '../../../core/auth/gps-permission.service';
import { AppButton } from '../app-button/app-button.component';
import { AppStatusBanner } from '../app-status-banner/app-status-banner.component';
import {
  APP_GPS_MODAL_COLORS,
  APP_GPS_MODAL_TEXTS,
} from './consts/app-gps-permission-modal.const';
import { AppGpsPermissionModalService } from './services/app-gps-permission-modal.service';

/**
 * Modal bloqueante a pantalla completa que solicita permiso de ubicación GPS
 * inmediatamente después del inicio de sesión.
 */
@Component({
  selector: 'app-gps-permission-modal',
  standalone: true,
  imports: [AppButton, AppStatusBanner],
  templateUrl: './app-gps-permission-modal.component.html',
  styleUrl: './app-gps-permission-modal.component.css',
  providers: [AppGpsPermissionModalService],
})
export class AppGpsPermissionModal {
  private readonly modalService = inject(AppGpsPermissionModalService);

  readonly status = input<GpsPermissionStatus>('prompt');
  readonly errorMessage = input<string | null>(null);

  readonly requestPermission = output<void>();
  readonly logoutRequested = output<void>();

  protected readonly colors = APP_GPS_MODAL_COLORS;
  protected readonly texts = APP_GPS_MODAL_TEXTS;

  protected readonly view = computed(() =>
    this.modalService.resolveViewState(this.status(), this.errorMessage()),
  );

  onRequestPermission(): void {
    if (this.view().actionDisabled) {
      return;
    }
    this.requestPermission.emit();
  }

  onLogout(): void {
    this.logoutRequested.emit();
  }
}
