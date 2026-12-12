import type { ApiUser } from '../../../../core/api/interfaz/api.interfaz';

export type PatternModalMode = 'register' | 'login';

export type PatternBannerType = 'error' | 'success' | 'warning' | 'info';

export interface PatternDotNode {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
}

export interface PatternBannerState {
  type: PatternBannerType;
  title: string;
  detail: string;
  accentColor: string;
  icon: string;
}

export interface PatternSavedPayload {
  pattern: string;
  dotsCount: number;
}

export interface PatternAuthSuccessPayload {
  user: ApiUser;
  deviceName: string;
}

export interface PatternOperationResult {
  ok: boolean;
  banner: PatternBannerState;
  authPayload?: PatternAuthSuccessPayload;
}
