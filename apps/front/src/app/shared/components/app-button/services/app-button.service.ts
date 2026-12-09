import { Injectable } from '@angular/core';
import type { AppButtonInputs } from '../interfaz/app-button.interfaz';
import { APP_BUTTON_DEFAULTS } from '../consts/app-button.const';

/**
 * Servicio de lógica reutilizable para <app-button>.
 * Encapsula el cómputo de estilos y cualquier regla de negocio del botón
 * para que el componente se mantenga limpio y la lógica sea testeable por separado.
 */
@Injectable()
export class AppButtonService {
  /** Calcula los estilos en línea a partir de los inputs del componente */
  computeStyles(inputs: Partial<AppButtonInputs>) {
    const styles: Record<string, string> = {
      backgroundColor: inputs.bgColor ?? APP_BUTTON_DEFAULTS.bgColor,
      color: inputs.textColor ?? APP_BUTTON_DEFAULTS.textColor,
      borderColor:
        inputs.borderColor || inputs.bgColor || APP_BUTTON_DEFAULTS.bgColor,
    };

    if (inputs.fullWidth) {
      styles['width'] = '100%';
    }

    return styles;
  }

  /** Indica si el botón debe mostrarse en estado de carga */
  isLoading(inputs: Partial<AppButtonInputs>): boolean {
    return inputs.loading ?? APP_BUTTON_DEFAULTS.loading;
  }

  /** Indica si el botón está deshabilitado */
  isDisabled(inputs: Partial<AppButtonInputs>): boolean {
    return inputs.disabled ?? APP_BUTTON_DEFAULTS.disabled;
  }
}
