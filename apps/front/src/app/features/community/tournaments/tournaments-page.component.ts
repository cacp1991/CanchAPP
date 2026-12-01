import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Tournament } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { CommunityService } from '../../../core/services/community.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { CopCurrencyPipe } from '../../../shared/pipes/cop-currency.pipe';

@Component({
  selector: 'app-tournaments-page',
  standalone: true,
  imports: [RouterLink, IconComponent, CopCurrencyPipe],
  templateUrl: './tournaments-page.component.html',
  styleUrl: './tournaments-page.component.css',
})
export class TournamentsPageComponent {
  private readonly authService = inject(AuthService);
  protected readonly communityService = inject(CommunityService);
  private readonly toastService = inject(ToastService);

  protected register(tournament: Tournament): void {
    if (tournament.registered || tournament.spotsLeft <= 0) {
      return;
    }
    if (!this.authService.requireAuthOrPrompt()) {
      return;
    }
    const ok = this.communityService.registerTournament(tournament.id);
    if (ok) {
      this.toastService.show(
        `Inscripción confirmada en "${tournament.name}".`,
        'success',
      );
    }
  }
}
