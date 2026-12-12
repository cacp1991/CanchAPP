import {
  Component,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { MenubarModule } from 'primeng/menubar';
import { BadgeModule } from 'primeng/badge';
import type { AppBottomNavVariant } from './interfaz/app-bottom-nav.interfaz';
import { APP_BOTTOM_NAV_DEFAULTS } from './consts/app-bottom-nav.const';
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
  private readonly navService = inject(AppBottomNavService);

  readonly activeRoute = input<string>('/');
  readonly activeColor = input<string>(APP_BOTTOM_NAV_DEFAULTS.activeColor);
  readonly isAdmin = input<boolean>(APP_BOTTOM_NAV_DEFAULTS.isAdmin);
  readonly unreadCount = input<number>(APP_BOTTOM_NAV_DEFAULTS.unreadCount);
  readonly variant = input<AppBottomNavVariant>(
    APP_BOTTOM_NAV_DEFAULTS.variant,
  );

  readonly routeChange = model<string>('/');
  readonly routeSelected = output<string>();

  readonly items = computed(() => this.navService.filterItems(this.isAdmin()));

  readonly unreadCountValue = computed(() => this.unreadCount());

  onItemSelect(route: string): void {
    this.routeChange.set(route);
    this.routeSelected.emit(route);
  }

  isItemActive(itemRoute: string): boolean {
    return this.navService.isActive(itemRoute, this.activeRoute());
  }

  resolveItemColor(itemRoute: string): string {
    if (this.variant() === 'floating' && this.isItemActive(itemRoute)) {
      return '#0B0F17';
    }
    return this.navService.resolveItemColor(this.isItemActive(itemRoute), {
      activeColor: this.activeColor(),
    });
  }
}
