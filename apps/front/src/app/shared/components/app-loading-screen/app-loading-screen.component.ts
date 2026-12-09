import {
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  APP_LOADING_SCREEN_DEFAULTS,
  APP_LOADING_SCREEN_LABELS,
} from './consts/app-loading-screen.const';
import { AppLoadingScreenService } from './services/app-loading-screen.service';

/**
 * Pantalla de carga a pantalla completa con spinner y barra de progreso.
 *
 * Se muestra mientras se despierta el backend en Render. La barra avanza de
 * forma simulada y se completa cuando el health check confirma que la API
 * está lista; después emite `dismissed` para que el contenedor la retire.
 *
 * @example
 * <app-loading-screen
 *   [backendReady]="backendReady()"
 *   (dismissed)="onLoadingDismissed()"
 * />
 */
@Component({
  selector: 'app-loading-screen',
  standalone: true,
  templateUrl: './app-loading-screen.component.html',
  styleUrl: './app-loading-screen.component.css',
  providers: [AppLoadingScreenService],
})
export class AppLoadingScreen implements OnInit, OnDestroy {
  private readonly loadingService = inject(AppLoadingScreenService);

  readonly title = input<string>(APP_LOADING_SCREEN_DEFAULTS.title);
  readonly highlight = input<string>(APP_LOADING_SCREEN_DEFAULTS.highlight);
  readonly message = input<string>(APP_LOADING_SCREEN_DEFAULTS.message);
  readonly hint = input<string>(APP_LOADING_SCREEN_DEFAULTS.hint);
  readonly minDurationMs = input<number>(
    APP_LOADING_SCREEN_DEFAULTS.minDurationMs,
  );
  readonly softDurationMs = input<number>(
    APP_LOADING_SCREEN_DEFAULTS.softDurationMs,
  );
  /** El health check respondió correctamente. */
  readonly backendReady = input<boolean>(false);
  /** El chequeo de arranque terminó (con éxito o por timeout). */
  readonly startupFinished = input<boolean>(false);

  /** Notifica que el fundido de salida terminó. */
  readonly dismissed = output<void>();

  readonly progress = signal<number>(APP_LOADING_SCREEN_DEFAULTS.startProgress);
  readonly closing = signal(false);

  protected readonly labels = APP_LOADING_SCREEN_LABELS;
  protected readonly statusMessage = computed(() =>
    this.loadingService.resolveMessage({
      progress: this.progress(),
      ready: this.backendReady(),
      finished: this.startupFinished(),
      message: this.message(),
    }),
  );

  private startedAt = 0;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private readonly timeouts = new Set<ReturnType<typeof setTimeout>>();
  private finished = false;

  ngOnInit(): void {
    this.startedAt = Date.now();
    this.ticker = setInterval(
      () => this.tick(),
      APP_LOADING_SCREEN_DEFAULTS.tickMs,
    );
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }

  private tick(): void {
    if (this.finished) {
      return;
    }

    const elapsed = Date.now() - this.startedAt;
    if (this.startupFinished() && elapsed >= this.minDurationMs()) {
      this.complete();
      return;
    }

    const nextProgress = this.loadingService.computeFakeProgress(
      elapsed,
      this.softDurationMs(),
    );
    this.progress.update((current) => Math.max(current, nextProgress));
  }

  private complete(): void {
    if (this.finished) {
      return;
    }

    this.finished = true;
    this.clearTicker();
    this.progress.set(100);

    this.schedule(() => {
      this.closing.set(true);
      this.schedule(
        () => this.dismissed.emit(),
        APP_LOADING_SCREEN_DEFAULTS.fadeMs,
      );
    }, APP_LOADING_SCREEN_DEFAULTS.completeHoldMs);
  }

  private schedule(callback: () => void, delayMs: number): void {
    const timer = setTimeout(() => {
      this.timeouts.delete(timer);
      callback();
    }, delayMs);
    this.timeouts.add(timer);
  }

  private clearTicker(): void {
    if (this.ticker !== null) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  private clearTimers(): void {
    this.clearTicker();
    for (const timer of this.timeouts) {
      clearTimeout(timer);
    }
    this.timeouts.clear();
  }
}
