import {
  Component,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import type { AppStatusBannerSeverity } from './interfaz/app-status-banner.interfaz';
import {
  APP_STATUS_BANNER_DEFAULTS,
  APP_STATUS_BANNER_SEVERITY,
} from './consts/app-status-banner.const';
import { AppStatusBannerService } from './services/app-status-banner.service';

/**
 * Wrapper de p-message / p-tag para alertas y notificaciones.
 *
 * @example
 * <app-status-banner title="Éxito" detail="Reserva confirmada" accentColor="#22C55E" />
 */
@Component({
  selector: 'app-status-banner',
  standalone: true,
  imports: [MessageModule, TagModule],
  templateUrl: './app-status-banner.component.html',
  styleUrl: './app-status-banner.component.css',
  providers: [AppStatusBannerService],
})
export class AppStatusBanner {
  private readonly bannerService = inject(AppStatusBannerService);

  readonly title = input<string>('');
  readonly detail = input<string>('');
  readonly icon = input<string>(APP_STATUS_BANNER_DEFAULTS.icon);
  readonly accentColor = input<string>('#94A3B8');
  readonly bgColor = input<string>(APP_STATUS_BANNER_DEFAULTS.bgColor);
  readonly timestamp = input<string>(APP_STATUS_BANNER_DEFAULTS.timestamp);
  readonly dismissible = input<boolean>(true);
  readonly actionLabel = input<string>(APP_STATUS_BANNER_DEFAULTS.actionLabel);

  readonly onClose = model<boolean>(false);
  readonly closed = output<void>();
  readonly actionClicked = output<void>();

  readonly styles = computed(() =>
    this.bannerService.resolveStyles({
      accentColor: this.accentColor(),
      bgColor: this.bgColor(),
    }),
  );

  readonly isAlert = computed(() =>
    this.bannerService.isAlert({ accentColor: this.accentColor() }),
  );

  readonly formattedTimestamp = computed(() =>
    this.bannerService.formatTimestamp({ timestamp: this.timestamp() }),
  );

  readonly displayTitle = computed(() =>
    this.bannerService.stripParentheses(this.title()),
  );

  readonly displayDetail = computed(() =>
    this.bannerService.stripParentheses(this.detail()),
  );

  close(): void {
    this.onClose.set(true);
    this.closed.emit();
  }

  triggerAction(): void {
    this.actionClicked.emit();
  }

  resolveSeverity(severity: AppStatusBannerSeverity): void {
    const preset = APP_STATUS_BANNER_SEVERITY[severity];
    if (preset) {
      // Nota: los inputs son señales de solo lectura; este método es referencia
      // para consumo externo. La asignación real se hace vía template.
    }
  }
}
