import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BookingService } from '../../../core/services/booking.service';
import { CommunityService } from '../../../core/services/community.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.css',
})
export class ProfilePageComponent {
  protected readonly authService = inject(AuthService);
  private readonly bookingService = inject(BookingService);
  private readonly communityService = inject(CommunityService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly initials = computed(() => {
    const name = this.authService.currentUser()?.fullName ?? 'CA';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  protected readonly roleLabel = computed(() => {
    const role = this.authService.currentUser()?.role;
    if (role === 'admin') {
      return 'Administrador de Club';
    }
    if (role === 'guest') {
      return 'Visitante';
    }
    return 'Deportista';
  });

  protected readonly activeBookingsCount = computed(
    () =>
      this.bookingService
        .bookings()
        .filter((item) => item.status !== 'Cancelada').length,
  );

  protected readonly joinedMatchesCount = computed(
    () =>
      this.communityService.openMatches().filter((item) => item.joined).length,
  );

  protected readonly registeredTournamentsCount = computed(
    () =>
      this.communityService.tournaments().filter((item) => item.registered)
        .length,
  );

  protected toggleBiometrics(): void {
    this.authService.toggleBiometric();
    const enabled = this.authService.biometricEnabled();
    this.toastService.show(
      enabled
        ? 'Ingreso rápido con biometría activado.'
        : 'Ingreso rápido con biometría desactivado.',
      'info',
    );
  }

  protected switchRole(role: 'deportista' | 'admin'): void {
    this.authService.switchDemoRole(role);
    this.toastService.show(
      role === 'admin'
        ? 'Vista cambiada a Administrador de Club.'
        : 'Vista cambiada a Deportista.',
      'info',
    );
  }

  protected logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth']);
  }
}
