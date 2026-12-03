import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  EXPLORER_COLORS,
  EXPLORER_DISCIPLINES,
  EXPLORER_TEXTS,
  INITIAL_EXPLORER_CLUBS,
} from './consts/components-explorer.const';
import type {
  ExplorerBannerState,
  ExplorerClubItem,
  ExplorerDisciplineId,
  ExplorerGpsMode,
} from './interfaz/components-explorer.interfaz';
import { ComponentsExplorerService } from './services/components-explorer.service';

@Component({
  selector: 'app-components-explorer',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppSidebarNav,
    AppButton,
    AppFormField,
    AppStatusBanner,
    AppConfirmModal,
    AppBottomNav,
  ],
  providers: [ComponentsExplorerService],
  templateUrl: './components-explorer.component.html',
  styleUrl: './components-explorer.component.css',
})
export class ComponentsExplorer {
  private readonly service = inject(ComponentsExplorerService);
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);

  protected readonly texts = EXPLORER_TEXTS;
  protected readonly colors = EXPLORER_COLORS;
  protected readonly disciplines = EXPLORER_DISCIPLINES;

  readonly isLoggedIn = this.sessionService.isAuthenticated;

  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  readonly searchQuery = signal<string>('');
  readonly gpsMode = signal<ExplorerGpsMode>('gps');
  readonly selectedDiscipline = signal<ExplorerDisciplineId | null>(null);
  readonly banner = signal<ExplorerBannerState | null>(null);
  readonly gpsModalVisible = signal<boolean>(false);

  readonly clubs = signal<ExplorerClubItem[]>(INITIAL_EXPLORER_CLUBS);

  readonly filteredClubs = computed(() =>
    this.service.filterAndSortClubs(
      this.clubs(),
      this.searchQuery(),
      this.selectedDiscipline(),
      this.gpsMode(),
    ),
  );

  readonly selectedDisciplineLabel = computed(() => {
    const id = this.selectedDiscipline();
    if (!id) {
      return '';
    }
    return this.disciplines.find((d) => d.id === id)?.label ?? '';
  });

  constructor() {
    this.searchControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => {
        this.searchQuery.set(value);
      });
  }

  getClubDistance(club: ExplorerClubItem): string {
    return this.service.formatDistance(
      this.service.getDistance(club, this.gpsMode()),
    );
  }

  getClubMeta(club: ExplorerClubItem): string {
    return this.service.formatClubMeta(club);
  }

  getClubPrice(club: ExplorerClubItem): string {
    return this.service.formatPricePerHour(club.priceCop);
  }

  toggleDiscipline(id: ExplorerDisciplineId): void {
    this.selectedDiscipline.update((current) => (current === id ? null : id));
  }

  clearFilters(): void {
    this.selectedDiscipline.set(null);
    this.searchControl.setValue('');
  }

  openGpsModal(): void {
    this.gpsModalVisible.set(true);
  }

  confirmGpsChange(): void {
    this.gpsModalVisible.set(false);
    this.gpsMode.update((mode) => (mode === 'gps' ? 'north' : 'gps'));
  }

  closeGpsModal(): void {
    this.gpsModalVisible.set(false);
  }

  toggleNotifications(): void {
    if (this.banner()) {
      this.banner.set(null);
      return;
    }
    this.banner.set({
      title: this.texts.notifBannerTitle,
      detail: this.texts.notifBannerDetail,
      icon: 'pi-bell',
      accentColor: this.colors.infoAccent,
      bgColor: this.colors.infoBg,
      actionLabel: this.texts.notifActionLabel,
    });
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  reserveClub(club: ExplorerClubItem): void {
    void this.router.navigate(['/reservar', club.courtId]);
  }

  navigateTo(route: string): void {
    void this.router.navigateByUrl(route);
  }

  onBottomNav(route: string): void {
    if (route === '/') {
      void this.router.navigate(['/auth']);
      return;
    }
    if (route === '/perfil') {
      void this.router.navigate(['/admin']);
      return;
    }
    void this.router.navigateByUrl(route);
  }
}
