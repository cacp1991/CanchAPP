import { Component, input, model, computed } from '@angular/core';
import { MenubarModule } from 'primeng/menubar';
import { BadgeModule } from 'primeng/badge';
import type {
  AppBottomNavInputs,
  AppBottomNavOutputs,
  AppBottomNavItem,
} from './interfaz/app-bottom-nav.interfaz';
import {
  APP_BOTTOM_NAV_DEFAULTS,
  APP_BOTTOM_NAV_ITEMS,
} from './consts/app-bottom-nav.const';
import { AppBottomNavService } from './services/app-bottom-nav.service';

/**
 * Barra inferior persistente (Inicio, Explorar, Reservas, Perfil/Admin) en todas las vistas autenticadas.
 *
 * @example
 * <app-bottom-nav activeRoute="/reservas" [isAdmin]="true" [unreadCount]="3" (routeChange)="onRouteChange($event)" />
 */
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [MenubarModule, BadgeModule],
  templateUrl: './app-bottom-nav.component.html',
  styleUrl: './app-bottom-nav.component.css',
  providers: [AppBottomNavService],
})
export class AppBottomNav {
  private readonly navService = new AppBottomNavService();

  readonly activeRoute = input<string>('/');
  readonly activeColor = input<string>(APP_BOTTOM_NAV_DEFAULTS['activeColor']);
  readonly isAdmin = input<boolean>(APP_BOTTOM_NAV_DEFAULTS['isAdmin']);
  readonly unreadCount = input<number>(APP_BOTTOM_NAV_DEFAULTS['unreadCount']);

  readonly routeChange = model<string>('/');

  readonly items = computed(() =>
    this.navService.filterItems(this.isAdmin())
  );

  readonly unreadCountValue = computed(() => this.unreadCount());

  onItemSelect(route: string): void {
    this.routeChange.set(route);
  }

  isItemActive(itemRoute: string): boolean {
    return this.navService.isActive(itemRoute, this.activeRoute());
  }

  resolveItemColor(itemRoute: string): string {
    return this.navService.resolveItemColor(
      this.isItemActive(itemRoute),
      { activeColor: this.activeColor() }
    );
  }
}
