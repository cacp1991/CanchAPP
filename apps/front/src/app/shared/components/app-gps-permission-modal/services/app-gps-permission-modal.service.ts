import { Injectable } from '@angular/core';
import type { GpsPermissionStatus } from '../../../../core/auth/gps-permission.service';
import {
  APP_GPS_MODAL_COLORS,
  APP_GPS_MODAL_TEXTS,
} from '../consts/app-gps-permission-modal.const';
import type { AppGpsPermissionModalViewState } from '../interfaz/app-gps-permission-modal.interfaz';

@Injectable()
export class AppGpsPermissionModalService {
  resolveViewState(
    status: GpsPermissionStatus,
    errorMessage: string | null,
  ): AppGpsPermissionModalViewState {
    if (status === 'unsupported') {
      return {
        title: APP_GPS_MODAL_TEXTS.title,
        description: APP_GPS_MODAL_TEXTS.unsupportedDescription,
        actionLabel: APP_GPS_MODAL_TEXTS.retryButton,
        actionDisabled: true,
        bannerTitle: APP_GPS_MODAL_TEXTS.unsupportedBannerTitle,
        bannerDetail:
          errorMessage ?? APP_GPS_MODAL_TEXTS.unsupportedDescription,
        bannerAccentColor: APP_GPS_MODAL_COLORS.error,
        bannerIcon: 'pi pi-times-circle',
      };
    }

    if (status === 'denied') {
      return {
        title: APP_GPS_MODAL_TEXTS.title,
        description: APP_GPS_MODAL_TEXTS.deniedDescription,
        actionLabel: APP_GPS_MODAL_TEXTS.retryButton,
        actionDisabled: false,
        bannerTitle: APP_GPS_MODAL_TEXTS.deniedBannerTitle,
        bannerDetail: errorMessage ?? APP_GPS_MODAL_TEXTS.deniedDescription,
        bannerAccentColor: APP_GPS_MODAL_COLORS.warning,
        bannerIcon: 'pi pi-exclamation-triangle',
      };
    }

    if (status === 'checking') {
      return {
        title: APP_GPS_MODAL_TEXTS.title,
        description: APP_GPS_MODAL_TEXTS.description,
        actionLabel: APP_GPS_MODAL_TEXTS.checkingButton,
        actionDisabled: true,
        bannerTitle: null,
        bannerDetail: null,
        bannerAccentColor: APP_GPS_MODAL_COLORS.lime,
        bannerIcon: 'pi pi-map-marker',
      };
    }

    return {
      title: APP_GPS_MODAL_TEXTS.title,
      description: APP_GPS_MODAL_TEXTS.description,
      actionLabel: APP_GPS_MODAL_TEXTS.allowButton,
      actionDisabled: false,
      bannerTitle: null,
      bannerDetail: null,
      bannerAccentColor: APP_GPS_MODAL_COLORS.lime,
      bannerIcon: 'pi pi-map-marker',
    };
  }
}
