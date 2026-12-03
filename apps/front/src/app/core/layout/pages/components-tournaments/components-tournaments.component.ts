import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppMediaCard } from '../../../../shared/components/app-media-card/app-media-card.component';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import type { AppSlotGridItem } from '../../../../shared/components/app-slot-grid/interfaz/app-slot-grid.interfaz';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  TOURNAMENTS_COLORS,
  TOURNAMENTS_TEXTS,
  TOURNAMENT_FILTERS,
} from './consts/components-tournaments.const';
import type {
  TournamentBannerState,
  TournamentFilter,
  TournamentItem,
} from './interfaz/components-tournaments.interfaz';
import { ComponentsTournamentsService } from './services/components-tournaments.service';

@Component({
  selector: 'app-components-tournaments',
  standalone: true,
  imports: [
    AppSidebarNav,
    AppMediaCard,
    AppButton,
    AppStatusBanner,
    AppSlotGrid,
    AppBottomNav,
  ],
  providers: [ComponentsTournamentsService],
  templateUrl: './components-tournaments.component.html',
  styleUrl: './components-tournaments.component.css',
})
export class ComponentsTournaments {
  private readonly service = inject(ComponentsTournamentsService);
  private readonly router = inject(Router);

  protected readonly texts = TOURNAMENTS_TEXTS;
  protected readonly colors = TOURNAMENTS_COLORS;

  readonly filterItems: AppSlotGridItem[] = TOURNAMENT_FILTERS.map((opt) => ({
    label: opt.label,
    value: opt.id,
  }));

  readonly tournaments = signal<TournamentItem[]>([]);
  readonly activeFilter = signal<TournamentFilter>('all');
  readonly banner = signal<TournamentBannerState | null>(null);

  readonly filteredTournaments = computed(() =>
    this.service.filterTournaments(this.tournaments(), this.activeFilter()),
  );

  readonly counts = computed(() =>
    this.service.computeCounts(this.tournaments()),
  );

  constructor() {
    void this.loadTournaments();
  }

  async loadTournaments(): Promise<void> {
    try {
      this.tournaments.set(await this.service.loadTournaments());
    } catch {
      this.tournaments.set([]);
    }
  }

  formatPrize(amount: number): string {
    return this.service.formatPrize(amount);
  }

  formatBadge(slots: number): string {
    return this.service.formatSlotsBadge(slots);
  }

  formatMeta(item: TournamentItem): string {
    return this.service.formatMeta(item);
  }

  getButtonLabel(item: TournamentItem): string {
    return this.service.getButtonLabel(item);
  }

  canEnroll(item: TournamentItem): boolean {
    return this.service.canEnroll(item);
  }

  onFilterChange(value: unknown): void {
    const next = value as TournamentFilter;
    if (next) {
      this.activeFilter.set(next);
    }
  }

  async onEnroll(item: TournamentItem): Promise<void> {
    const result = await this.service.enroll(this.tournaments(), item.id);
    this.tournaments.set(result.updatedList);
    this.banner.set(result.banner);
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  navigateTo(route: string): void {
    void this.router.navigateByUrl(route);
  }

  goBack(): void {
    void this.router.navigateByUrl('/explorar');
  }
}
