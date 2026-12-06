import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppButton } from '../app-button/app-button.component';
import { AppFormField } from '../app-form-field/app-form-field.component';
import { AppStatusBanner } from '../app-status-banner/app-status-banner.component';
import {
  APP_PATTERN_MODAL_COLORS,
  APP_PATTERN_MODAL_CONFIG,
  APP_PATTERN_MODAL_ERRORS,
  APP_PATTERN_MODAL_NODES,
  APP_PATTERN_MODAL_TEXTS,
} from './consts/app-pattern-modal.const';
import type {
  PatternAuthSuccessPayload,
  PatternBannerState,
  PatternModalMode,
  PatternSavedPayload,
} from './interfaz/app-pattern-modal.interfaz';
import { AppPatternModalService } from './services/app-pattern-modal.service';

/**
 * Modal interactivo con cuadrícula de patrón de 9 puntos (3x3) para
 * registrar o autenticar el patrón biométrico del usuario.
 */
@Component({
  selector: 'app-pattern-modal',
  standalone: true,
  imports: [ReactiveFormsModule, AppButton, AppFormField, AppStatusBanner],
  templateUrl: './app-pattern-modal.component.html',
  styleUrl: './app-pattern-modal.component.css',
  providers: [AppPatternModalService],
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:pointerup)': 'finishPointerDraw()',
  },
})
export class AppPatternModal {
  private readonly patternService = inject(AppPatternModalService);

  readonly visible = model<boolean>(false);
  readonly mode = input<PatternModalMode>('login');
  readonly initialEmail = input<string>('');

  readonly patternSaved = output<PatternSavedPayload>();
  readonly authenticated = output<PatternAuthSuccessPayload>();
  readonly fallbackToEmailCode = output<string>();
  readonly closed = output<boolean>();

  protected readonly nodes = APP_PATTERN_MODAL_NODES;
  protected readonly config = APP_PATTERN_MODAL_CONFIG;
  protected readonly colors = APP_PATTERN_MODAL_COLORS;
  protected readonly texts = APP_PATTERN_MODAL_TEXTS;
  protected readonly emailErrors = APP_PATTERN_MODAL_ERRORS;

  readonly selectedDots = signal<number[]>([]);
  readonly isDrawing = signal<boolean>(false);
  readonly loading = signal<boolean>(false);
  readonly banner = signal<PatternBannerState | null>(null);
  private completedStroke = false;
  private strokeMovedMultiple = false;

  readonly polylinePoints = computed(() =>
    this.patternService.buildPolylinePoints(this.selectedDots()),
  );

  readonly isPatternValid = computed(() =>
    this.patternService.isValidPattern(this.selectedDots()),
  );

  readonly emailControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.email,
      Validators.pattern(APP_PATTERN_MODAL_CONFIG.emailPattern),
    ],
  });

  constructor() {
    effect(() => {
      if (!this.visible()) {
        return;
      }
      this.selectedDots.set([]);
      this.isDrawing.set(false);
      this.completedStroke = false;
      this.strokeMovedMultiple = false;
      this.loading.set(false);
      this.banner.set(null);

      if (this.mode() === 'login') {
        const seed =
          this.initialEmail().trim() ||
          this.patternService.getRememberedEmail();
        if (seed) {
          this.emailControl.setValue(seed);
        }
      }
    });
  }

  onEscape(): void {
    if (this.visible()) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.visible.set(false);
    this.isDrawing.set(false);
    this.loading.set(false);
    this.closed.emit(true);
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  clearPattern(): void {
    this.selectedDots.set([]);
    this.isDrawing.set(false);
    this.completedStroke = false;
    this.strokeMovedMultiple = false;
    this.banner.set(null);
  }

  onDotPointerDown(dotId: number, event: PointerEvent): void {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement | null;
    if (target?.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }

    this.banner.set(null);
    this.isDrawing.set(true);
    this.strokeMovedMultiple = false;

    if (this.completedStroke || this.selectedDots().length === 0) {
      this.completedStroke = false;
      this.selectedDots.set([dotId]);
      return;
    }

    this.appendDot(dotId);
  }

  onBoardPointerMove(event: PointerEvent): void {
    if (!this.isDrawing()) {
      return;
    }
    const doc = (event.currentTarget as HTMLElement | null)?.ownerDocument;
    const hit = doc?.elementFromPoint(event.clientX, event.clientY);
    const dotEl = hit?.closest('[data-dot-id]') as HTMLElement | null;
    const rawId = dotEl?.dataset['dotId'];
    const dotId = rawId ? Number(rawId) : NaN;
    if (!Number.isInteger(dotId)) {
      return;
    }
    if (this.appendDot(dotId)) {
      this.strokeMovedMultiple = true;
    }
  }

  finishPointerDraw(): void {
    if (!this.isDrawing()) {
      return;
    }
    this.isDrawing.set(false);
    if (this.strokeMovedMultiple) {
      this.completedStroke = true;
    }
  }

  private appendDot(dotId: number): boolean {
    const current = this.selectedDots();
    if (
      current.includes(dotId) ||
      current.length >= APP_PATTERN_MODAL_CONFIG.maxDots
    ) {
      return false;
    }
    this.selectedDots.set([...current, dotId]);
    return true;
  }

  onConfirmRegisterPattern(): void {
    if (!this.isPatternValid()) {
      this.banner.set({
        type: 'warning',
        title: 'Patrón demasiado corto',
        detail: `Conecta al menos ${APP_PATTERN_MODAL_CONFIG.minDots} puntos distintos en el tablero.`,
        accentColor: APP_PATTERN_MODAL_COLORS.warning,
        icon: 'pi pi-exclamation-triangle',
      });
      return;
    }

    const selected = this.selectedDots();
    this.visible.set(false);
    this.patternSaved.emit({
      pattern: this.patternService.serializePattern(selected),
      dotsCount: selected.length,
    });
  }

  async onAuthenticateSubmit(): Promise<void> {
    if (this.emailControl.invalid) {
      this.emailControl.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const result = await this.patternService.verifyPatternLogin(
      this.emailControl.value,
      this.selectedDots(),
    );
    this.loading.set(false);
    this.banner.set(result.banner);

    if (result.ok && result.authPayload) {
      this.visible.set(false);
      this.authenticated.emit(result.authPayload);
    }
  }

  useEmailCodeFallback(): void {
    const email = this.emailControl.value.trim();
    this.visible.set(false);
    this.loading.set(false);
    this.fallbackToEmailCode.emit(email);
  }
}
