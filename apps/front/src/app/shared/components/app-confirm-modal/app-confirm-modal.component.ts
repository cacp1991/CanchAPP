import { Component, input, model, output, computed } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import type {
  AppConfirmModalInputs,
  AppConfirmModalOutputs,
  AppConfirmModalSeverity,
} from './interfaz/app-confirm-modal.interfaz';
import {
  APP_CONFIRM_MODAL_DEFAULTS,
  APP_CONFIRM_MODAL_PRESETS,
} from './consts/app-confirm-modal.const';
import { AppConfirmModalService } from './services/app-confirm-modal.service';

/**
 * Wrapper de p-dialog para modales GPS, cancelación y biometría.
 *
 * @example
 * <app-confirm-modal [visible]="showModal" title="¿Cancelar reserva?" [(onConfirm)]="confirmed" />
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
  readonly accentColor = input<string>(APP_CONFIRM_MODAL_DEFAULTS['accentColor']);
  readonly confirmLabel = input<string>(APP_CONFIRM_MODAL_DEFAULTS['confirmLabel']);
  readonly cancelLabel = input<string>(APP_CONFIRM_MODAL_DEFAULTS['cancelLabel']);

  readonly onConfirm = output<boolean>();
  readonly onClose = output<boolean>();

  readonly styles = computed(() =>
    this.modalService.resolveStyles({
      accentColor: this.accentColor(),
    })
  );

  readonly isCritical = computed(() =>
    this.modalService.isCritical({ accentColor: this.accentColor() })
  );

  confirm(): void {
    this.visible.set(false);
    this.onConfirm.emit(true);
  }

  cancel(): void {
    this.visible.set(false);
    this.onClose.emit(true);
  }

  getPreset(severity: AppConfirmModalSeverity): {
    title: string;
    confirmLabel: string;
    cancelLabel: string;
  } {
    return this.modalService.getPreset(severity);
  }
}
