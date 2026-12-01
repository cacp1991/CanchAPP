import { Component, input, model, computed } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import type {
  AppButtonInputs,
  AppButtonOutputs,
  AppButtonVariant,
} from './interfaz/app-button.interfaz';
import { APP_BUTTON_DEFAULTS, APP_BUTTON_VARIANTS } from './consts/app-button.const';
import { AppButtonService } from './services/app-button.service';

/**
 * Wrapper reutilizable sobre p-button de PrimeNG.
 *
 * @example
 * <app-button label="Ingresar" icon="pi pi-sign-in" bgColor="#A3E635" textColor="#0B0F17" />
 */
@Component({
  selector: 'app-button',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './app-button.component.html',
  styleUrl: './app-button.component.css',
  providers: [AppButtonService],
})
export class AppButton {
  /** Entradas tipadas según la interfaz del componente */
  readonly label = input<string>(APP_BUTTON_DEFAULTS.label);
  readonly icon = input<string>(APP_BUTTON_DEFAULTS.icon ?? '');
  readonly bgColor = input<string>(APP_BUTTON_DEFAULTS.bgColor);
  readonly textColor = input<string>(APP_BUTTON_DEFAULTS.textColor);
  readonly borderColor = input<string>(APP_BUTTON_DEFAULTS.borderColor);
  readonly loading = input<boolean>(APP_BUTTON_DEFAULTS.loading);
  readonly disabled = input<boolean>(APP_BUTTON_DEFAULTS.disabled);

  /** Emite el clic del botón */
  readonly onClick = model<boolean>(false);

  /** Estilos computados por el servicio a partir de los inputs actuales */
  readonly styles = computed(() =>
    new AppButtonService().computeStyles({
      bgColor: this.bgColor(),
      textColor: this.textColor(),
      borderColor: this.borderColor(),
    })
  );

  /** Estado de carga resuelto */
  readonly isLoading = computed(() =>
    new AppButtonService().isLoading({ loading: this.loading() })
  );

  /** Estado deshabilitado resuelto */
  readonly isDisabled = computed(() =>
    new AppButtonService().isDisabled({ disabled: this.disabled() })
  );

  /** Resuelve una variante predefinida si se desea usar */
  resolveVariant(variant?: AppButtonVariant): { bg: string; text: string } | undefined {
    return variant ? APP_BUTTON_VARIANTS[variant] : undefined;
  }
}
