import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="modal-backdrop"
        [class.is-sheet]="variant() === 'sheet'"
        role="dialog"
        aria-modal="true"
      >
        <button
          type="button"
          class="backdrop-dismiss"
          aria-label="Cerrar ventana"
          (click)="closed.emit()"
        ></button>
        <div
          [class.modal-card]="variant() === 'center'"
          [class.bottom-sheet]="variant() === 'sheet'"
          class="modal-panel"
        >
          @if (variant() === 'sheet') {
            <div class="sheet-handle"></div>
          }
          <ng-content />
        </div>
      </div>
    }
  `,
  styles: [
    `
      .backdrop-dismiss {
        position: fixed;
        inset: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
        padding: 0;
      }
      .modal-panel {
        position: relative;
        z-index: 1;
      }
    `,
  ],
})
export class ModalComponent {
  readonly open = input<boolean>(false);
  readonly variant = input<'center' | 'sheet'>('center');
  readonly closed = output<void>();
}
