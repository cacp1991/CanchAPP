import { Injectable } from '@angular/core';
import type { AppStatusBannerInputs } from '../interfaz/app-status-banner.interfaz';
import { APP_STATUS_BANNER_DEFAULTS } from '../consts/app-status-banner.const';

/**
 * Servicio de lógica reutilizable para <app-status-banner>.
 * Encapsula la resolución de colores según severidad y el formato de timestamp.
 */
@Injectable()
export class AppStatusBannerService {
  /** Resuelve los estilos según la severidad o los inputs personalizados */
  resolveStyles(inputs: Partial<AppStatusBannerInputs>) {
    return {
      accentColor: inputs.accentColor ?? '#94A3B8',
      bgColor: inputs.bgColor ?? '',
    };
  }

  /** Formatea el timestamp para mostrar */
  formatTimestamp(inputs: Partial<AppStatusBannerInputs>): string {
    return inputs.timestamp ?? '';
  }

  /** Indica si el banner debe mostrar ícono de alerta */
  isAlert(inputs: Partial<AppStatusBannerInputs>): boolean {
    return inputs.accentColor === '#EAB308';
  }
}
