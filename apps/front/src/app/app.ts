import { Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { StartupService } from './core/config/services/startup.service';
import { AppLoadingScreen } from './shared/components/app-loading-screen/app-loading-screen.component';

@Component({
  imports: [RouterModule, AppLoadingScreen],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly startup = inject(StartupService);

  protected readonly booting = signal(true);
  protected readonly backendReady = signal(false);
  protected readonly startupFinished = signal(false);

  constructor() {
    void this.startup.whenReady().then(
      (ready) => {
        this.backendReady.set(ready);
        this.startupFinished.set(true);
      },
      () => {
        this.backendReady.set(false);
        this.startupFinished.set(true);
      },
    );
  }

  protected onLoadingDismissed(): void {
    this.booting.set(false);
  }
}
