import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppMediaCard } from '../../../../shared/components/app-media-card/app-media-card.component';
import { AppPagination } from '../../../../shared/components/app-pagination/app-pagination.component';
import { paginateItems } from '../../../../shared/components/app-pagination/services/app-pagination.service';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  MY_RESERVATIONS_COLORS,
  MY_RESERVATIONS_FILTERS,
  MY_RESERVATIONS_TEXTS,
} from './consts/components-my-reservations.const';
import type {
  ReservationBadgeStyle,
  ReservationBannerState,
  ReservationFilter,
  ReservationItem,
} from './interfaz/components-my-reservations.interfaz';
import { ComponentsMyReservationsService } from './services/components-my-reservations.service';

/**
 * Página Mis Reservas conectada a /api/reservations (HU-11).
 */
@Component({
  selector: 'app-components-my-reservations',
  standalone: true,
  imports: [
    AppSidebarNav,
    AppMediaCard,
    AppButton,
    AppConfirmModal,
    AppStatusBanner,
    AppSlotGrid,
    AppBottomNav,
    AppPagination,
  ],
  templateUrl: './components-my-reservations.component.html',
  styleUrl: './components-my-reservations.component.css',
  providers: [ComponentsMyReservationsService],
})
export class ComponentsMyReservationsComponent {
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);
  protected readonly reservationsService = inject(
    ComponentsMyReservationsService,
  );

  protected readonly texts = MY_RESERVATIONS_TEXTS;
  protected readonly colors = MY_RESERVATIONS_COLORS;
  protected readonly filters = MY_RESERVATIONS_FILTERS;

  readonly banner = signal<ReservationBannerState | null>(null);
  readonly isAdmin = this.sessionService.isAdmin;
  readonly pendingCancelId = signal<string | null>(null);
  readonly cancelModalVisible = signal<boolean>(false);
  readonly payingId = signal<string | null>(null);
  readonly loading = signal<boolean>(true);
  readonly skeletonItems = [1, 2, 3];
  readonly currentPage = signal<number>(1);
  readonly pageSize = 6;
  readonly paginatedReservations = computed(() =>
    paginateItems(
      this.reservationsService.filteredReservations(),
      this.currentPage(),
      this.pageSize,
    ),
  );

  constructor() {
    let lastUserId: string | null | undefined = undefined;
    effect(() => {
      const userId = this.sessionService.currentUser()?.id ?? null;
      if (lastUserId === userId) return;
      const isInitial = lastUserId === undefined;
      lastUserId = userId;
      if (!isInitial) {
        untracked(() => {
          void this.refreshReservations();
        });
      }
    });
    void this.refreshReservations();
  }

  private async refreshReservations(): Promise<void> {
    if (this.reservationsService.filteredReservations().length === 0) {
      this.loading.set(true);
    }
    try {
      await this.reservationsService.loadReservations();
    } catch {
      // Mantiene lista vacía sin mocks si el backend aún no responde
    } finally {
      this.loading.set(false);
    }
  }

  badgeStyle(item: ReservationItem): ReservationBadgeStyle {
    return this.reservationsService.getBadgeStyle(item);
  }

  onFilterChange(value: unknown): void {
    const next = (value as ReservationFilter) || 'all';
    this.reservationsService.activeFilter.set(next);
    this.currentPage.set(1);
  }

  async payReservation(item: ReservationItem): Promise<void> {
    if (!this.reservationsService.canPay(item) || this.payingId()) return;
    this.payingId.set(item.id);
    try {
      const result = await this.reservationsService.payReservation(item.id);
      this.banner.set(result.banner);
    } finally {
      this.payingId.set(null);
    }
  }

  requestCancel(item: ReservationItem): void {
    if (!this.reservationsService.canCancel(item)) return;
    this.pendingCancelId.set(item.id);
    this.cancelModalVisible.set(true);
  }

  async confirmCancel(): Promise<void> {
    const id = this.pendingCancelId();
    this.cancelModalVisible.set(false);
    this.pendingCancelId.set(null);
    if (!id) return;

    const result = await this.reservationsService.cancelReservation(id);
    this.banner.set(result.banner);
  }

  closeCancelModal(): void {
    this.cancelModalVisible.set(false);
    this.pendingCancelId.set(null);
  }

  goToNewReservation(): void {
    void this.router.navigate(['/reservar']);
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  onNavigate(route: string): void {
    if (route === '/') {
      void this.router.navigate([
        this.sessionService.isAuthenticated() ? '/explorar' : '/auth',
      ]);
      return;
    }
    if (route === '/explorar') {
      void this.router.navigate(['/explorar']);
      return;
    }
    if (route === '/perfil') {
      void this.router.navigate([this.isAdmin() ? '/admin' : '/explorar']);
    }
  }
}
