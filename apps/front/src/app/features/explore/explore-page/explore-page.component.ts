import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CatalogService,
  GpsPermissionState,
} from '../../../core/services/catalog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { CopCurrencyPipe } from '../../../shared/pipes/cop-currency.pipe';

@Component({
  selector: 'app-explore-page',
  standalone: true,
  imports: [RouterLink, IconComponent, ModalComponent, CopCurrencyPipe],
  templateUrl: './explore-page.component.html',
  styleUrl: './explore-page.component.css',
})
export class ExplorePageComponent {
  protected readonly catalogService = inject(CatalogService);
  protected readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);

  protected readonly searchQuery = signal('');
  protected readonly selectedDisciplineId = signal<string | null>(null);
  protected readonly locationModalOpen = signal(false);

  protected readonly hasSearchFilter = computed(
    () => this.searchQuery().trim().length >= 2,
  );

  protected readonly showMinLengthHint = computed(() => {
    const len = this.searchQuery().trim().length;
    return len === 1;
  });

  protected readonly filteredCourts = computed(() => {
    const courts = this.catalogService.orderedCourts();
    const disciplineId = this.selectedDisciplineId();
    const query = this.searchQuery().trim().toLowerCase();

    return courts.filter((court) => {
      if (disciplineId && court.disciplineId !== disciplineId) {
        return false;
      }
      if (query.length >= 2) {
        const haystack =
          `${court.venueName} ${court.neighborhood} ${court.city} ${court.name} ${court.disciplineName}`.toLowerCase();
        return haystack.includes(query);
      }
      return true;
    });
  });

  protected readonly shouldShowResults = computed(
    () =>
      this.hasSearchFilter() ||
      this.selectedDisciplineId() !== null ||
      this.catalogService.isGpsEnabled(),
  );

  protected onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value.slice(0, 50));
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
  }

  protected selectDiscipline(id: string): void {
    this.selectedDisciplineId.update((current) => (current === id ? null : id));
  }

  protected clearDiscipline(): void {
    this.selectedDisciplineId.set(null);
  }

  protected applyGpsChoice(mode: GpsPermissionState): void {
    this.catalogService.setGpsPermission(mode);
    this.locationModalOpen.set(false);
    if (mode === 'precise') {
      this.toastService.show(
        'Ubicación precisa activada. Clubes ordenados por cercanía.',
        'success',
      );
    } else if (mode === 'approximate') {
      this.toastService.show(
        'Ubicación aproximada activada. Clubes ordenados por cercanía.',
        'info',
      );
    } else if (mode === 'denied') {
      this.toastService.show(
        'Permiso denegado. Puedes usar el buscador por sede o barrio.',
        'warning',
      );
    }
  }
}
