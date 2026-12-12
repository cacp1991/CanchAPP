import {
  Component,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { ButtonModule } from 'primeng/button';
import type {
  AppButtonSvgIcon,
  AppButtonType,
  AppButtonVariant,
} from './interfaz/app-button.interfaz';
import {
  APP_BUTTON_DEFAULTS,
  APP_BUTTON_VARIANTS,
} from './consts/app-button.const';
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
  host: {
    '[class.full-width]': 'fullWidth()',
  },
})
export class AppButton {
  private readonly buttonService = inject(AppButtonService);

  /** Entradas tipadas según la interfaz del componente */
  readonly label = input<string>(APP_BUTTON_DEFAULTS.label);
  readonly icon = input<string>(APP_BUTTON_DEFAULTS.icon ?? '');
  readonly bgColor = input<string>(APP_BUTTON_DEFAULTS.bgColor);
  readonly textColor = input<string>(APP_BUTTON_DEFAULTS.textColor);
  readonly borderColor = input<string>(APP_BUTTON_DEFAULTS.borderColor);
  readonly loading = input<boolean>(APP_BUTTON_DEFAULTS.loading);
  readonly disabled = input<boolean>(APP_BUTTON_DEFAULTS.disabled);
  readonly buttonType = input<AppButtonType>(APP_BUTTON_DEFAULTS.buttonType);
  readonly fullWidth = input<boolean>(APP_BUTTON_DEFAULTS.fullWidth);
  readonly rounded = input<boolean>(APP_BUTTON_DEFAULTS.rounded);
  readonly glow = input<boolean>(APP_BUTTON_DEFAULTS.glow);
  readonly iconColor = input<string>(APP_BUTTON_DEFAULTS.iconColor);
  readonly svgIcon = input<AppButtonSvgIcon>(APP_BUTTON_DEFAULTS.svgIcon);
  readonly compact = input<boolean>(APP_BUTTON_DEFAULTS.compact);
  readonly skeleton = input<boolean>(APP_BUTTON_DEFAULTS.skeleton);

  /** Emite el clic del botón (compatibilidad two-way y evento directo) */
  readonly onClick = model<boolean>(false);
  readonly clicked = output<MouseEvent>();

  /** Estilos computados por el servicio a partir de los inputs actuales */
  readonly styles = computed(() =>
    this.buttonService.computeStyles({
      bgColor: this.bgColor(),
      textColor: this.textColor(),
      borderColor: this.borderColor(),
      fullWidth: this.fullWidth(),
    }),
  );

  /** Estado de carga resuelto */
  readonly isLoading = computed(() =>
    this.buttonService.isLoading({ loading: this.loading() }),
  );

  /** Estado deshabilitado resuelto */
  readonly isDisabled = computed(() =>
    this.buttonService.isDisabled({ disabled: this.disabled() }),
  );

  /** Alias para evitar colisión con la referencia de template #icon */
  readonly iconClass = computed(() => this.icon());

  handleClick(event: MouseEvent): void {
    this.onClick.set(true);
    this.clicked.emit(event);
  }

  /** Resuelve una variante predefinida si se desea usar */
  resolveVariant(
    variant?: AppButtonVariant,
  ): { bg: string; text: string } | undefined {
    return variant ? APP_BUTTON_VARIANTS[variant] : undefined;
  }
}
