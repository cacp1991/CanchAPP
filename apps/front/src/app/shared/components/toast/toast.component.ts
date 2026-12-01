import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (toastService.toast(); as current) {
      <div class="toast-wrapper" role="status" aria-live="polite">
        <div
          class="toast-pill"
          [class.toast-success]="current.kind === 'success'"
          [class.toast-warning]="current.kind === 'warning'"
          [class.toast-error]="current.kind === 'error'"
          [class.toast-info]="current.kind === 'info'"
        >
          <app-icon
            [name]="
              current.kind === 'success' ? 'check-circle' : 'alert-triangle'
            "
            [size]="18"
          />
          <span class="toast-text">{{ current.text }}</span>
          <button
            type="button"
            class="toast-close"
            aria-label="Cerrar aviso"
            (click)="toastService.dismiss()"
          >
            <app-icon name="x" [size]="15" />
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .toast-wrapper {
        position: fixed;
        top: 16px;
        left: 50%;
        transform: translateX(-50%);
        width: calc(100% - 28px);
        max-width: 402px;
        z-index: 100;
        pointer-events: none;
      }
      .toast-pill {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 16px;
        font-size: 0.85rem;
        font-weight: 600;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(12px);
      }
      .toast-success {
        background: rgba(16, 48, 38, 0.96);
        border: 1px solid rgba(16, 185, 129, 0.6);
        color: #d1fae5;
      }
      .toast-warning {
        background: rgba(48, 34, 12, 0.96);
        border: 1px solid rgba(245, 158, 11, 0.65);
        color: #fef3c7;
      }
      .toast-error {
        background: rgba(54, 18, 22, 0.96);
        border: 1px solid rgba(239, 68, 68, 0.65);
        color: #fee2e2;
      }
      .toast-info {
        background: rgba(19, 26, 41, 0.96);
        border: 1px solid rgba(163, 230, 53, 0.55);
        color: #f1f5f9;
      }
      .toast-text {
        flex: 1;
      }
      .toast-close {
        background: transparent;
        border: 0;
        color: inherit;
        cursor: pointer;
        padding: 2px;
        display: inline-flex;
        opacity: 0.8;
      }
    `,
  ],
})
export class ToastComponent {
  protected readonly toastService = inject(ToastService);
}
