import { CommonModule } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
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
})
export class AppSidebarNav {
  private readonly service = inject(AppSidebarNavService);
  private readonly router = inject(Router, { optional: true });

  readonly activeRoute = input<string>('');
  readonly subtitle = input<string>(APP_SIDEBAR_NAV_DEFAULTS.brandSubtitle);
  readonly items = input<AppSidebarNavItem[]>(APP_SIDEBAR_NAV_ITEMS);

  readonly routeSelected = output<string>();

  protected readonly brandTitle = APP_SIDEBAR_NAV_DEFAULTS.brandTitle;

  isItemActive(route: string): boolean {
    return this.service.isActive(route, this.activeRoute());
  }

  onSelect(item: AppSidebarNavItem): void {
    this.routeSelected.emit(item.route);
    void this.router?.navigateByUrl(item.route);
  }
}
