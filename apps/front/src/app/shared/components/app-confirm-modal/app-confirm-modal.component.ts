import { Component, input, model, output, computed } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import type { AppConfirmModalSeverity } from './interfaz/app-confirm-modal.interfaz';
import { APP_CONFIRM_MODAL_DEFAULTS } from './consts/app-confirm-modal.const';
import { AppConfirmModalService } from './services/app-confirm-modal.service';

/**
 * Wrapper de p-dialog para modales GPS, cancelación y biometría.
 *
 * @example
 * <app-confirm-modal [visible]="showModal" title="¿Cancelar reserva?" (confirmed)="onConfirmed()" />
 */
@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [DialogModule],
  templateUrl: './app-confirm-modal.component.html',
  styleUrl: './app-confirm-modal.component.css',
  providers: [AppConfirmModalService],
})
export class AppConfirmModal {
  private readonly modalService = new AppConfirmModalService();

  readonly visible = model<boolean>(false);
  readonly title = input<string>('');
  readonly message = input<string>('');
  readonly icon = input<string>(APP_CONFIRM_MODAL_DEFAULTS['icon']);
  readonly accentColor = input<string>(
    APP_CONFIRM_MODAL_DEFAULTS['accentColor'],
  );
  readonly confirmLabel = input<string>(
    APP_CONFIRM_MODAL_DEFAULTS['confirmLabel'],
  );
  readonly cancelLabel = input<string>(
    APP_CONFIRM_MODAL_DEFAULTS['cancelLabel'],
  );

  readonly confirmed = output<boolean>();
  readonly closed = output<boolean>();

  readonly styles = computed(() =>
    this.modalService.resolveStyles({
      accentColor: this.accentColor(),
    }),
  );

  readonly isCritical = computed(() =>
    this.modalService.isCritical({ accentColor: this.accentColor() }),
  );

  confirm(): void {
    this.visible.set(false);
    this.confirmed.emit(true);
  }

  cancel(): void {
    this.visible.set(false);
    this.closed.emit(true);
  }

  onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancel();
    }
  }

  getPreset(severity: AppConfirmModalSeverity): {
    title: string;
    confirmLabel: string;
    cancelLabel: string;
  } {
    return this.modalService.getPreset(severity);
  }
}
