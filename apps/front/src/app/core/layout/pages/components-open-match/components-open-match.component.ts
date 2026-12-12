import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
    AppMapboxPicker,
    AppPagination,
  ],
  providers: [ComponentsOpenMatchService],
  templateUrl: './components-open-match.component.html',
  styleUrl: './components-open-match.component.css',
})
export class ComponentsOpenMatch {
  private readonly service = inject(ComponentsOpenMatchService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly sessionService = inject(SessionService);

  protected readonly texts = OPEN_MATCH_TEXTS;
  protected readonly colors = OPEN_MATCH_COLORS;

  readonly filterItems: AppSlotGridItem[] = OPEN_MATCH_FILTERS.map((opt) => ({
    label: opt.label,
    value: opt.id,
  }));

  readonly isAdmin = this.sessionService.isAdmin;

  readonly matches = signal<OpenMatchItem[]>([]);
  readonly activeFilter = signal<OpenMatchFilter>('all');
  readonly banner = signal<OpenMatchBannerState | null>(null);
  readonly mapCenter = signal<MapCoordinates>({ lat: 4.667, lng: -74.054 });
  readonly selectedMapPoint = signal<MapCoordinates | null>(null);
  readonly simulating = signal<boolean>(false);
  readonly currentPage = signal<number>(1);
  readonly pageSize = 6;

  readonly filteredMatches = computed(() =>
    this.service.filterMatches(this.matches(), this.activeFilter()),
  );

  readonly paginatedMatches = computed(() =>
    paginateItems(this.filteredMatches(), this.currentPage(), this.pageSize),
  );

  readonly matchMarkers = computed<MapVenueMarker[]>(() => {
    const seen = new Set<string>();
    const list: MapVenueMarker[] = [];
    for (const item of this.filteredMatches()) {
      if (item.latitude === undefined || item.longitude === undefined) {
        continue;
      }
      const key = item.venueId ?? item.id;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: key,
        courtId: item.courtId,
        title: item.venue,
        subtitle: `${item.disciplineLabel} · ${item.scheduleLabel}`,
        territoryLabel: item.city,
        lat: item.latitude,
        lng: item.longitude,
      });
    }
    return list;
  });

  readonly counts = computed(() => this.service.computeCounts(this.matches()));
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
          void this.loadMatches();
        });
      }
    });
    void this.loadMatches();
  }

  async loadMatches(): Promise<void> {
    if (this.matches().length === 0) {
      this.loading.set(true);
    }
    try {
      const loaded = await this.service.loadMatches();
      this.matches.set(loaded);

      const requestedVenueId =
        this.route?.snapshot?.queryParamMap?.get('venueId') ?? null;
      const focused = requestedVenueId
        ? loaded.find((m) => m.venueId === requestedVenueId)
        : loaded.find(
            (m) => m.latitude !== undefined && m.longitude !== undefined,
          );
      if (
        focused &&
        focused.latitude !== undefined &&
        focused.longitude !== undefined
      ) {
        const coords = { lat: focused.latitude, lng: focused.longitude };
        this.mapCenter.set(coords);
        this.selectedMapPoint.set(coords);
      }
    } catch {
      this.matches.set([]);
    } finally {
      this.loading.set(false);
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
      this.currentPage.set(1);
    }
  }

  async onJoinMatch(item: OpenMatchItem): Promise<void> {
    const result = await this.service.joinMatch(this.matches(), item.id);
    this.matches.set(result.updatedList);
    this.banner.set(result.banner);
  }

  async onMapPointSelected(coords: MapCoordinates): Promise<void> {
    this.selectedMapPoint.set(coords);
    this.mapCenter.set(coords);
    this.simulating.set(true);
    try {
      const result = await this.service.bootstrapPointIntoOpenMatches(
        coords,
        this.matches(),
      );
      this.matches.set(result.updatedList);
      this.banner.set(result.banner);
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
      detail: marker.subtitle ?? 'Sede deportiva seleccionada en el mapa.',
      icon: 'pi-map-marker',
      accentColor: this.colors.lime,
      bgColor: this.colors.successBg,
    });
  }

  focusMatchOnMap(item: OpenMatchItem): void {
    if (item.latitude === undefined || item.longitude === undefined) return;
    const coords = { lat: item.latitude, lng: item.longitude };
    this.mapCenter.set(coords);
    this.selectedMapPoint.set(coords);
    this.banner.set({
      title: `${item.sportIcon} ${item.venue}`,
      detail: `${item.city ?? ''} ${item.neighborhood ? '· ' + item.neighborhood : ''} · ${item.scheduleLabel}`,
      icon: 'pi-map-marker',
      accentColor: this.colors.lime,
      bgColor: this.colors.successBg,
    });
  }

  reserveMatchCourt(item: OpenMatchItem): void {
    if (item.courtId) {
      void this.router.navigate(['/reservar', item.courtId]);
    } else {
      void this.router.navigate(['/reservar']);
    }
  }

  async onSimulateMore(): Promise<void> {
    if (this.simulating()) return;
    this.simulating.set(true);
    try {
      const result = await this.service.generateMoreMatches();
      this.matches.set(result.matches);
      this.banner.set(result.banner);
    } finally {
      this.simulating.set(false);
    }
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
