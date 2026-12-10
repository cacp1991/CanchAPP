import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppMapboxPicker } from '../../../../shared/components/app-mapbox-picker/app-mapbox-picker.component';
import type {
  MapCoordinates,
  MapVenueMarker,
} from '../../../../shared/components/app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';
import { AppMediaCard } from '../../../../shared/components/app-media-card/app-media-card.component';
import { AppPagination } from '../../../../shared/components/app-pagination/app-pagination.component';
import { paginateItems } from '../../../../shared/components/app-pagination/services/app-pagination.service';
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
    AppMapboxPicker,
    AppPagination,
  ],
  providers: [ComponentsTournamentsService],
  templateUrl: './components-tournaments.component.html',
  styleUrl: './components-tournaments.component.css',
})
export class ComponentsTournaments {
  private readonly service = inject(ComponentsTournamentsService);
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);

  protected readonly texts = TOURNAMENTS_TEXTS;
  protected readonly colors = TOURNAMENTS_COLORS;

  readonly filterItems: AppSlotGridItem[] = TOURNAMENT_FILTERS.map((opt) => ({
    label: opt.label,
    value: opt.id,
  }));

  readonly isAdmin = this.sessionService.isAdmin;

  readonly tournaments = signal<TournamentItem[]>([]);
  readonly activeFilter = signal<TournamentFilter>('all');
  readonly banner = signal<TournamentBannerState | null>(null);
  readonly mapCenter = signal<MapCoordinates>({ lat: 4.667, lng: -74.054 });
  readonly selectedMapPoint = signal<MapCoordinates | null>(null);
  readonly simulating = signal<boolean>(false);
  readonly currentPage = signal<number>(1);
  readonly pageSize = 6;

  readonly filteredTournaments = computed(() =>
    this.service.filterTournaments(this.tournaments(), this.activeFilter()),
  );

  readonly paginatedTournaments = computed(() =>
    paginateItems(
      this.filteredTournaments(),
      this.currentPage(),
      this.pageSize,
    ),
  );

  readonly tournamentMarkers = computed<MapVenueMarker[]>(() => {
    const seen = new Set<string>();
    const list: MapVenueMarker[] = [];
    for (const item of this.filteredTournaments()) {
      if (item.latitude === undefined || item.longitude === undefined) {
        continue;
      }
      const key = item.venueId ?? item.id;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: key,
        title: item.title,
        subtitle: `${item.venue} · ${item.dateLabel}`,
        territoryLabel: item.city,
        lat: item.latitude,
        lng: item.longitude,
      });
    }
    return list;
  });

  readonly counts = computed(() =>
    this.service.computeCounts(this.tournaments()),
  );
  readonly loading = signal<boolean>(true);
  readonly skeletonItems = [1, 2, 3];

  constructor() {
    let lastUserId: string | null | undefined = undefined;
    effect(() => {
      const userId = this.sessionService.currentUser()?.id ?? null;
      if (lastUserId === userId) return;
      const isInitial = lastUserId === undefined;
      lastUserId = userId;
      if (!isInitial) {
        untracked(() => {
          void this.loadTournaments();
        });
      }
    });
    void this.loadTournaments();
  }

  async loadTournaments(): Promise<void> {
    if (this.tournaments().length === 0) {
      this.loading.set(true);
    }
    try {
      const loaded = await this.service.loadTournaments();
      this.tournaments.set(loaded);
      const firstWithGeo = loaded.find(
        (t) => t.latitude !== undefined && t.longitude !== undefined,
      );
      if (
        firstWithGeo &&
        firstWithGeo.latitude !== undefined &&
        firstWithGeo.longitude !== undefined
      ) {
        const coords = {
          lat: firstWithGeo.latitude,
          lng: firstWithGeo.longitude,
        };
        this.mapCenter.set(coords);
        this.selectedMapPoint.set(coords);
      }
    } catch {
      this.tournaments.set([]);
    } finally {
      this.loading.set(false);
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
      this.currentPage.set(1);
    }
  }

  async onEnroll(item: TournamentItem): Promise<void> {
    const result = await this.service.enroll(this.tournaments(), item.id);
    this.tournaments.set(result.updatedList);
    this.banner.set(result.banner);
  }

  async onMapPointSelected(coords: MapCoordinates): Promise<void> {
    this.selectedMapPoint.set(coords);
    this.mapCenter.set(coords);
    this.simulating.set(true);
    try {
      const res = await this.service.bootstrapPointIntoTournaments(
        coords,
        this.tournaments(),
      );
      this.tournaments.set(res.updatedList);
      this.banner.set(res.banner);
    } finally {
      this.simulating.set(false);
    }
  }

  onMapMarkerSelected(marker: MapVenueMarker): void {
    const coords = { lat: marker.lat, lng: marker.lng };
    this.mapCenter.set(coords);
    this.selectedMapPoint.set(coords);
    this.banner.set({
      title: marker.title,
      detail: marker.subtitle ?? 'Sede del torneo en el mapa.',
      icon: 'pi-map-marker',
      accentColor: this.colors.lime,
      bgColor: this.colors.successBg,
    });
  }

  focusTournamentOnMap(item: TournamentItem): void {
    if (item.latitude === undefined || item.longitude === undefined) return;
    const coords = { lat: item.latitude, lng: item.longitude };
    this.mapCenter.set(coords);
    this.selectedMapPoint.set(coords);
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  navigateTo(route: string): void {
    if (route === '/perfil') {
      void this.router.navigateByUrl(
        this.isAdmin() ? '/admin' : '/explorar',
      );
      return;
    }
    void this.router.navigateByUrl(route);
  }

  goBack(): void {
    void this.router.navigateByUrl('/explorar');
  }
}
