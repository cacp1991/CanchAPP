import { CommonModule } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../../core/auth/session.service';
import {
  APP_SIDEBAR_NAV_DEFAULTS,
  APP_SIDEBAR_NAV_ITEMS,
} from './consts/app-sidebar-nav.const';
import type { AppSidebarNavItem } from './interfaz/app-sidebar-nav.interfaz';
import { AppSidebarNavService } from './services/app-sidebar-nav.service';

@Component({
  selector: 'app-sidebar-nav',
  standalone: true,
  imports: [CommonModule],
  providers: [AppSidebarNavService],
  templateUrl: './app-sidebar-nav.component.html',
  styleUrl: './app-sidebar-nav.component.css',
  host: {
    '[class.is-hidden]': '!isVisible()',
  },
})
export class AppSidebarNav {
  private readonly service = inject(AppSidebarNavService);
  private readonly session = inject(SessionService, { optional: true });
  private readonly router = inject(Router, { optional: true });

  readonly activeRoute = input<string>('');
  readonly subtitle = input<string>(APP_SIDEBAR_NAV_DEFAULTS.brandSubtitle);
  readonly items = input<AppSidebarNavItem[]>(APP_SIDEBAR_NAV_ITEMS);
  readonly requireAuth = input<boolean>(false);
  readonly loading = input<boolean>(APP_SIDEBAR_NAV_DEFAULTS.loading);
  readonly skeletonCount = input<number>(
    APP_SIDEBAR_NAV_DEFAULTS.skeletonCount,
  );

  readonly routeSelected = output<string>();

  protected readonly brandTitle = APP_SIDEBAR_NAV_DEFAULTS.brandTitle;

  readonly skeletonItems = computed(() =>
    Array.from({ length: Math.max(1, this.skeletonCount()) }, (_, idx) => idx),
  );

  readonly isVisible = computed(
    () =>
      !this.requireAuth() ||
      (this.session ? this.session.isAuthenticated() : false),
  );
  readonly currentUser = computed(() => this.session?.currentUser() ?? null);
  readonly isAdmin = computed(() => this.session?.isAdmin() ?? false);
  readonly visibleItems = computed(() =>
    this.service.filterItems(this.items(), this.isAdmin()),
  );
  readonly roleLabel = computed(() =>
    this.isAdmin() ? 'Administrador' : 'Deportista',
  );

  isItemActive(route: string): boolean {
    return this.service.isActive(route, this.activeRoute());
  }

  onSelect(item: AppSidebarNavItem): void {
    this.routeSelected.emit(item.route);
    void this.router?.navigateByUrl(item.route);
  }

  onLogout(): void {
    this.session?.logout();
    void this.router?.navigateByUrl('/auth', { replaceUrl: true });
  }
}
