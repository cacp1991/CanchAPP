import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BookingService } from '../../../core/services/booking.service';
import { CatalogService } from '../../../core/services/catalog.service';
import { CommunityService } from '../../../core/services/community.service';
import { NotificationService } from '../../../core/services/notification.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { CopCurrencyPipe } from '../../../shared/pipes/cop-currency.pipe';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, IconComponent, CopCurrencyPipe],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
})
export class HomePageComponent {
  protected readonly authService = inject(AuthService);
  private readonly bookingService = inject(BookingService);
  private readonly catalogService = inject(CatalogService);
  private readonly communityService = inject(CommunityService);
  protected readonly notificationService = inject(NotificationService);

  protected readonly firstName = computed(() => {
    const name = this.authService.currentUser()?.fullName ?? 'Deportista';
    return name.split(' ')[0];
  });

  protected readonly nextBooking = computed(
    () =>
      this.bookingService
        .bookings()
        .find((item) => item.status !== 'Cancelada') ?? null,
  );

  protected readonly openMatchesCount = computed(
    () =>
      this.communityService.openMatches().filter((item) => item.spotsLeft > 0)
        .length,
  );

  protected readonly tournamentsCount = computed(
    () => this.communityService.tournaments().length,
  );

  protected readonly featuredCourts = computed(() =>
    this.catalogService.courts().slice(0, 3),
  );
}
