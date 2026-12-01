import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatchLevel, OpenMatch } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { CommunityService } from '../../../core/services/community.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';

type LevelFilter = 'Todos' | MatchLevel;

@Component({
  selector: 'app-open-matches-page',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './open-matches-page.component.html',
  styleUrl: './open-matches-page.component.css',
})
export class OpenMatchesPageComponent {
  private readonly authService = inject(AuthService);
  private readonly communityService = inject(CommunityService);
  private readonly toastService = inject(ToastService);

  protected readonly levels: LevelFilter[] = [
    'Todos',
    'Recreativo',
    'Intermedio',
    'Avanzado',
  ];
  protected readonly selectedLevel = signal<LevelFilter>('Todos');

  protected readonly visibleMatches = computed(() => {
    const level = this.selectedLevel();
    const list = this.communityService.openMatches();
    if (level === 'Todos') {
      return list;
    }
    return list.filter((item) => item.level === level);
  });

  protected setLevel(level: LevelFilter): void {
    this.selectedLevel.set(level);
  }

  protected joinMatch(match: OpenMatch): void {
    if (match.joined || match.spotsLeft <= 0) {
      return;
    }
    if (!this.authService.requireAuthOrPrompt()) {
      return;
    }
    const ok = this.communityService.joinMatch(match.id);
    if (ok) {
      this.toastService.show(
        `Te uniste al partido de ${match.disciplineName} en ${match.venueName}.`,
        'success',
      );
    }
  }
}
