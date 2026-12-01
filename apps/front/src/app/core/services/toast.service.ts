import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'warning' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  kind: ToastKind;
  text: string;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private readonly _toast = signal<ToastMessage | null>(null);
  private nextId = 1;
  private timerId: ReturnType<typeof setTimeout> | null = null;

  readonly toast = this._toast.asReadonly();

  show(text: string, kind: ToastKind = 'success', durationMs = 3600): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
    }
    const currentId = this.nextId++;
    this._toast.set({ id: currentId, kind, text });
    this.timerId = setTimeout(() => {
      if (this._toast()?.id === currentId) {
        this._toast.set(null);
      }
    }, durationMs);
  }

  dismiss(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this._toast.set(null);
  }
}
