import type {
  AppStatusBannerInputs,
  AppStatusBannerSeverity,
} from '../interfaz/app-status-banner.interfaz';

/**
 * Valores por defecto y constantes del componente <app-status-banner>.
 */

export const APP_STATUS_BANNER_DEFAULTS: Required<
  Omit<AppStatusBannerInputs, 'title' | 'detail' | 'accentColor'>
> = {
  icon: 'pi pi-info-circle',
  bgColor: '',
  timestamp: '',
  actionLabel: '',
};

/** Mapeo de severidad a colores (según tokens del documento de especificación) */
export const APP_STATUS_BANNER_SEVERITY: Record<
  AppStatusBannerSeverity,
  { accent: string; bg: string; icon: string }
> = {
  success: { accent: '#22C55E', bg: '#ECFDF5', icon: 'pi pi-check-circle' },
  warn: {
    accent: '#EAB308',
    bg: '#FEF9C3',
    icon: 'pi pi-exclamation-triangle',
  },
  error: { accent: '#EF4444', bg: '#FEF2F2', icon: 'pi pi-times-circle' },
  info: { accent: '#94A3B8', bg: '#F1F5F9', icon: 'pi pi-info-circle' },
};
