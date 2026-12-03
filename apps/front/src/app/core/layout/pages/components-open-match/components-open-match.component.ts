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
  OPEN_MATCH_COLORS,
  OPEN_MATCH_FILTERS,
  OPEN_MATCH_TEXTS,
} from './consts/components-open-match.const';
import type {
  OpenMatchBannerState,
  OpenMatchFilter,
  OpenMatchItem,
} from './interfaz/components-open-match.interfaz';
import { ComponentsOpenMatchService } from './services/components-open-match.service';

@Component({
  selector: 'app-components-open-match',
  standalone: true,
  imports: [
    AppSidebarNav,
    AppMediaCard,
    AppButton,
    AppStatusBanner,
    AppSlotGrid,
    AppBottomNav,
  ],
  providers: [ComponentsOpenMatchService],
  templateUrl: './components-open-match.component.html',
  styleUrl: './components-open-match.component.css',
})
export class ComponentsOpenMatch {
  private readonly service = inject(ComponentsOpenMatchService);
  private readonly router = inject(Router);

  protected readonly texts = OPEN_MATCH_TEXTS;
  protected readonly colors = OPEN_MATCH_COLORS;

  readonly filterItems: AppSlotGridItem[] = OPEN_MATCH_FILTERS.map((opt) => ({
    label: opt.label,
    value: opt.id,
  }));

  readonly matches = signal<OpenMatchItem[]>([]);
  readonly activeFilter = signal<OpenMatchFilter>('all');
  readonly banner = signal<OpenMatchBannerState | null>(null);

  readonly filteredMatches = computed(() =>
    this.service.filterMatches(this.matches(), this.activeFilter()),
  );

  readonly counts = computed(() => this.service.computeCounts(this.matches()));

  constructor() {
    void this.loadMatches();
  }

  async loadMatches(): Promise<void> {
    try {
      this.matches.set(await this.service.loadMatches());
    } catch {
      this.matches.set([]);
    }
  }

  formatEyebrow(item: OpenMatchItem): string {
    return this.service.formatEyebrow(item);
  }

  formatTitle(item: OpenMatchItem): string {
    return this.service.formatTitle(item);
  }

  formatSubtitle(item: OpenMatchItem): string {
    return this.service.formatSubtitle(item);
  }

  getButtonLabel(item: OpenMatchItem): string {
    return this.service.getButtonLabel(item);
  }

  canJoin(item: OpenMatchItem): boolean {
    return this.service.canJoin(item);
  }

  onFilterChange(value: unknown): void {
    const next = value as OpenMatchFilter;
    if (next) {
      this.activeFilter.set(next);
    }
  }

  async onJoinMatch(item: OpenMatchItem): Promise<void> {
    const result = await this.service.joinMatch(this.matches(), item.id);
    this.matches.set(result.updatedList);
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
