import { Injectable } from '@angular/core';
import type { AppMediaCardInputs } from '../interfaz/app-media-card.interfaz';
import { APP_MEDIA_CARD_DEFAULTS } from '../consts/app-media-card.const';

/**
 * Servicio de lógica reutilizable para <app-media-card>.
 * Encapsula la resolución de variantes y la generación de URLs de imagen.
 */
@Injectable()
export class AppMediaCardService {
  /** Resuelve los estilos de la tarjeta según variante e inputs */
  resolveStyles(inputs: Partial<AppMediaCardInputs>) {
    return {
      badgeColor: inputs['badgeColor'] ?? APP_MEDIA_CARD_DEFAULTS['badgeColor'],
    };
  }

  /** Genera la URL de imagen con fallback */
  resolveImageUrl(inputs: Partial<AppMediaCardInputs>): string {
    return inputs.imageUrl ?? 'assets/images/placeholder.svg';
  }

  /** Indica si la tarjeta tiene acción asociada */
  hasAction(inputs: Partial<AppMediaCardInputs>): boolean {
    return !!inputs.actionLabel;
  }
}
