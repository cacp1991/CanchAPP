import type { GpsPermissionStatus } from '../../../../core/auth/gps-permission.service';

export interface AppGpsPermissionModalInputs {
  status: GpsPermissionStatus;
  errorMessage: string | null;
}

export interface AppGpsPermissionModalViewState {
  title: string;
  description: string;
  actionLabel: string;
  actionDisabled: boolean;
  bannerTitle: string | null;
  bannerDetail: string | null;
  bannerAccentColor: string;
  bannerIcon: string;
}
