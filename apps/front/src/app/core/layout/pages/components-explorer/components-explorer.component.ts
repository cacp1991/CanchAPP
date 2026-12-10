import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SessionService } from '../../../../core/auth/session.service';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppMapboxPicker } from '../../../../shared/components/app-mapbox-picker/app-mapbox-picker.component';
import { AppPagination } from '../../../../shared/components/app-pagination/app-pagination.component';
import { paginateItems } from '../../../../shared/components/app-pagination/services/app-pagination.service';
import type {
  MapCoordinates,
  MapVenueMarker,
} from '../../../../shared/components/app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  EXPLORER_COLORS,
  EXPLORER_GPS_COORDS,
  EXPLORER_TEXTS,
} from './consts/components-explorer.const';
import type {
  ExplorerBannerState,
  ExplorerClubItem,
  ExplorerDisciplineId,
  ExplorerDisciplineItem,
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
    AppStatusBanner,
    AppConfirmModal,
    AppBottomNav,
    AppMapboxPicker,
    AppPagination,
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

  readonly isLoggedIn = this.sessionService.isAuthenticated;
  readonly isAdmin = this.sessionService.isAdmin;

  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  readonly searchQuery = signal<string>('');
  readonly gpsMode = signal<ExplorerGpsMode>('gps');
  readonly customCoords = signal<MapCoordinates | null>(null);
  readonly activeLocationLabel = signal<string>('');
  readonly selectedDiscipline = signal<ExplorerDisciplineId | null>(null);
  readonly banner = signal<ExplorerBannerState | null>(null);
  readonly gpsModalVisible = signal<boolean>(false);

  readonly disciplines = signal<ExplorerDisciplineItem[]>([]);
  readonly clubs = signal<ExplorerClubItem[]>([]);
  readonly loadingClubs = signal<boolean>(true);
  readonly clubSkeletons = [1, 2, 3, 4];
  readonly simulating = signal<boolean>(false);
  readonly locatingGps = signal<boolean>(false);
  readonly clubsPage = signal<number>(1);
  readonly clubsPageSize = 6;
  readonly bannerTargetRoute = signal<string>('/reservas');
  readonly bannerTargetQueryParams = signal<Record<string, string> | null>(
    null,
  );

  readonly activeCoords = computed<MapCoordinates>(
    () => this.customCoords() ?? EXPLORER_GPS_COORDS[this.gpsMode()],
  );

  readonly filteredClubs = computed(() =>
    this.service.filterAndSortClubs(
      this.clubs(),
      this.searchQuery(),
      this.selectedDiscipline(),
      this.gpsMode(),
    ),
  );

  readonly paginatedClubs = computed(() =>
    paginateItems(
      this.filteredClubs(),
      this.clubsPage(),
      this.clubsPageSize,
    ),
  );

  readonly mapMarkers = computed<MapVenueMarker[]>(() => {
    const seen = new Set<string>();
    const markers: MapVenueMarker[] = [];
    for (const club of this.filteredClubs()) {
      if (club.latitude === undefined || club.longitude === undefined) {
        continue;
      }
      const key = club.venueId ?? club.id;
      if (seen.has(key)) continue;
      seen.add(key);
      markers.push({
        id: key,
        courtId: club.courtId,
        title: club.name,
        subtitle: `${club.courtLabel} · ${club.neighborhood}`,
        territoryLabel: club.territoryType,
        lat: club.latitude,
        lng: club.longitude,
        priceCop: club.priceCop,
      });
    }
    return markers;
  });

  readonly selectedDisciplineLabel = computed(() => {
    const id = this.selectedDiscipline();
    if (!id) {
      return '';
    }
    return this.disciplines().find((d) => d.id === id)?.label ?? '';
  });

  constructor() {
    let lastUserId: string | null | undefined = undefined;

    this.searchControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => {
        this.searchQuery.set(value);
        this.clubsPage.set(1);
      });

    this.router.events
      .pipe(
        filter(
          (ev): ev is NavigationEnd =>
            ev instanceof NavigationEnd &&
            ev.urlAfterRedirects.startsWith('/explorar'),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        void this.loadExplorerData();
      });

    effect(() => {
      const userId = this.sessionService.currentUser()?.id ?? null;
      if (lastUserId === userId) return;
      const isInitial = lastUserId === undefined;
      lastUserId = userId;
      untracked(() => {
        void this.refreshOnSessionChange(userId, !isInitial);
      });
    });

    void this.loadExplorerData();
  }

  private async refreshOnSessionChange(
    userId: string | null,
    reloadClubs: boolean,
  ): Promise<void> {
    if (userId) {
      const savedCoords = await this.service.loadDefaultUserLocation(userId);
      if (savedCoords) {
        this.customCoords.set(savedCoords);
        await this.loadExplorerData();
        const place = await this.service.resolvePlaceLabel(
          savedCoords,
          this.clubs(),
        );
        this.activeLocationLabel.set(place.label);
        return;
      }
    }
    if (reloadClubs) {
      await this.loadExplorerData();
    }
  }

  async loadExplorerData(): Promise<void> {
    if (this.clubs().length === 0) {
      this.loadingClubs.set(true);
    }
    try {
      const { clubs, disciplines } = await this.service.loadExplorerData(
        this.gpsMode(),
        this.customCoords(),
      );
      this.clubs.set(clubs);
      this.disciplines.set(disciplines);
    } catch {
      this.clubs.set([]);
      this.disciplines.set([]);
    } finally {
      this.loadingClubs.set(false);
    }
  }

  async onMapLocationUpdated(coords: MapCoordinates): Promise<void> {
    this.customCoords.set(coords);
    await this.loadExplorerData();
    const place = await this.service.resolvePlaceLabel(coords, this.clubs());
    this.activeLocationLabel.set(place.label);

    const user = this.sessionService.currentUser();
    if (user) {
      await this.service.persistUserLocation(
        user.id,
        coords,
        place.label,
        place.city,
        place.neighborhood || null,
      );
    }

    const nearest = this.filteredClubs()[0];
    if (!nearest || nearest.distanceKm > 8) {
      const created = await this.service.bootstrapPointAndOpenMatches(
        coords,
        user?.id,
      );
      if (created) {
        await this.loadExplorerData();
        this.activeLocationLabel.set(
          created.venue.neighborhood
            ? `${created.venue.city} · ${created.venue.neighborhood}`
            : created.venue.city,
        );
        this.bannerTargetRoute.set('/partidos');
        this.bannerTargetQueryParams.set({ venueId: created.venue.id });
        this.banner.set({
          title: `Centro cargado en ${created.venue.city}: ${created.venue.name}`,
          detail: `${created.discipline.name} · Ya disponible en Partidos Abiertos, Torneos y Reservar.`,
          icon: 'pi-map-marker',
          accentColor: this.colors.infoAccent,
          bgColor: this.colors.infoBg,
          actionLabel: 'Ver en Partidos Abiertos',
        });
      }
    }
  }

  async onSimulateCenters(): Promise<void> {
    if (this.simulating()) return;
    this.simulating.set(true);
    try {
      await this.service.generateMoreDemoCenters();
      await this.loadExplorerData();
      this.clubsPage.set(1);
      this.bannerTargetRoute.set('/partidos');
      this.bannerTargetQueryParams.set(null);
      this.banner.set({
        title: 'Centros y deportes simulados con Faker',
        detail:
          'Se agregaron centros deportivos, partidos abiertos, torneos y fechas de reserva aleatorias.',
        icon: 'pi-sparkles',
        accentColor: this.colors.infoAccent,
        bgColor: this.colors.infoBg,
        actionLabel: 'Ir a Partidos Abiertos',
      });
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 429) {
        const msg =
          (error.error as { message?: string } | undefined)?.message ??
          'Espera unos segundos antes de generar más centros.';
        this.bannerTargetRoute.set('/explorar');
        this.bannerTargetQueryParams.set(null);
        this.banner.set({
          title: 'Límite de simulación alcanzado',
          detail: msg,
          icon: 'pi-clock',
          accentColor: this.colors.infoAccent,
          bgColor: this.colors.infoBg,
        });
      }
    } finally {
      this.simulating.set(false);
    }
  }

  openClubMatches(club: ExplorerClubItem): void {
    if (club.venueId) {
      void this.router.navigate(['/partidos'], {
        queryParams: { venueId: club.venueId },
      });
    } else {
      void this.router.navigate(['/partidos']);
    }
  }

  onBannerAction(): void {
    const route = this.bannerTargetRoute();
    const queryParams = this.bannerTargetQueryParams();
    if (queryParams) {
      void this.router.navigate([route], { queryParams });
    } else {
      void this.router.navigateByUrl(route);
    }
  }

  onMapMarkerSelected(marker: MapVenueMarker): void {
    if (marker.courtId) {
      void this.router.navigate(['/reservar', marker.courtId]);
    }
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
    this.clubsPage.set(1);
    void this.loadExplorerData();
  }

  clearFilters(): void {
    this.selectedDiscipline.set(null);
    this.searchControl.setValue('');
    this.clubsPage.set(1);
    void this.loadExplorerData();
  }

  async useBrowserLocation(): Promise<void> {
    if (this.locatingGps()) return;
    this.locatingGps.set(true);
    try {
      const res = await this.service.resolveBrowserLocation(
        this.activeCoords(),
      );
      await this.onMapLocationUpdated(res.coords);
      if (!this.banner()) {
        const placeLabel = this.activeLocationLabel() || 'Zona actual';
        this.bannerTargetRoute.set('/explorar');
        this.bannerTargetQueryParams.set(null);
        this.banner.set({
          title: res.ok
            ? `Ubicación: ${placeLabel}`
            : 'Ubicación de respaldo aplicada',
          detail: res.message,
          icon: 'pi-map-marker',
          accentColor: this.colors.infoAccent,
          bgColor: this.colors.infoBg,
        });
      }
    } finally {
      this.locatingGps.set(false);
    }
  }

  openGpsModal(): void {
    this.gpsModalVisible.set(true);
  }

  confirmGpsChange(): void {
    this.gpsModalVisible.set(false);
    this.customCoords.set(null);
    this.gpsMode.update((mode) => (mode === 'gps' ? 'north' : 'gps'));
    void this.loadExplorerData();
  }

  closeGpsModal(): void {
    this.gpsModalVisible.set(false);
  }

  async toggleNotifications(): Promise<void> {
    if (this.banner()) {
      this.banner.set(null);
      return;
    }

    const user = this.sessionService.currentUser();
    if (!user) {
      this.banner.set({
        title: this.texts.notifEmptyTitle,
        detail: this.texts.notifGuestDetail,
        icon: 'pi-bell',
        accentColor: this.colors.infoAccent,
        bgColor: this.colors.infoBg,
      });
      return;
    }

    try {
      const notifications = await this.service.loadUnreadNotifications(user.id);
      this.bannerTargetRoute.set('/reservas');
      this.bannerTargetQueryParams.set(null);
      if (notifications.length === 0) {
        this.banner.set({
          title: this.texts.notifEmptyTitle,
          detail: this.texts.notifEmptyDetail,
          icon: 'pi-bell',
          accentColor: this.colors.infoAccent,
          bgColor: this.colors.infoBg,
          actionLabel: this.texts.notifActionLabel,
        });
        return;
      }

      const latest = notifications[0];
      this.banner.set({
        title: latest.title,
        detail: latest.detail,
        icon: 'pi-bell',
        accentColor: this.colors.infoAccent,
        bgColor: this.colors.infoBg,
        actionLabel: this.texts.notifActionLabel,
      });
    } catch {
      this.banner.set({
        title: this.texts.notifEmptyTitle,
        detail: this.texts.notifEmptyDetail,
        icon: 'pi-bell',
        accentColor: this.colors.infoAccent,
        bgColor: this.colors.infoBg,
      });
    }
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

  onLogout(): void {
    this.sessionService.logout();
    void this.router.navigateByUrl('/auth', { replaceUrl: true });
  }

  onBottomNav(route: string): void {
    if (route === '/') {
      void this.router.navigate([this.isLoggedIn() ? '/explorar' : '/auth']);
      return;
    }
    if (route === '/perfil') {
      void this.router.navigate([this.isAdmin() ? '/admin' : '/explorar']);
      return;
    }
    void this.router.navigateByUrl(route);
  }
}
