import { Injectable } from '@angular/core';
import type { AppStatusBannerInputs } from '../interfaz/app-status-banner.interfaz';

/**
 * Servicio de lógica reutilizable para <app-status-banner>.
 * Encapsula la resolución de colores según severidad y el formato de timestamp.
 */
@Injectable()
export class AppStatusBannerService {
  /** Resuelve los estilos CSS válidos según la severidad o los inputs personalizados */
  resolveStyles(inputs: Partial<AppStatusBannerInputs>) {
    const accent = inputs.accentColor ?? '#94A3B8';
    const bg = inputs.bgColor || undefined;
    return {
      borderLeftColor: accent,
      borderColor: bg ? accent : undefined,
      backgroundColor: bg,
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

  /** Elimina de la vista cualquier texto entre paréntesis en notificaciones. */
  stripParentheses(text: string): string {
    return text
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
}
