import { Component, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppMapboxPicker } from '../../../../shared/components/app-mapbox-picker/app-mapbox-picker.component';
import type {
  MapCoordinates,
  MapVenueMarker,
} from '../../../../shared/components/app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import { AppVenueCourtModal } from '../../../../shared/components/app-venue-court-modal/app-venue-court-modal.component';
import type {
  VenueCourtModalSubmitPayload,
  VenueModalDisciplineOption,
} from '../../../../shared/components/app-venue-court-modal/interfaz/app-venue-court-modal.interfaz';
import {
  PANEL_ADMIN_COLORS,
  PANEL_ADMIN_ERROR_MAPS,
  PANEL_ADMIN_LIMITS,
  PANEL_ADMIN_TEXTS,
} from './consts/panel-admin.const';
import type {
  AdminBannerState,
  DisciplineOption,
} from './interfaz/panel-admin.interfaz';
import { PanelAdminService } from './services/panel-admin.service';

/**
 * Página exclusiva de Administración del Club (HU-15 y HU-16) conectada a NestJS.
 */
@Component({
  selector: 'app-panel-admin',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppSidebarNav,
    AppFormField,
    AppButton,
    AppStatusBanner,
    AppConfirmModal,
    AppBottomNav,
    AppMapboxPicker,
    AppVenueCourtModal,
  ],
  templateUrl: './panel-admin.component.html',
  styleUrl: './panel-admin.component.css',
  providers: [PanelAdminService],
})
export class PanelAdminComponent {
  private readonly router = inject(Router);
  protected readonly adminService = inject(PanelAdminService);

  protected readonly texts = PANEL_ADMIN_TEXTS;
  protected readonly colors = PANEL_ADMIN_COLORS;
  protected readonly errorMaps = PANEL_ADMIN_ERROR_MAPS;
  protected readonly tomorrowIso = this.adminService.getTomorrowIso();

  readonly disciplines = computed<DisciplineOption[]>(() =>
    this.adminService.disciplines().map((d) => ({
      label: d.name,
      value: d.name,
    })),
  );

  readonly disciplinesCount = computed(
    () => this.adminService.disciplines().length,
  );

  readonly courtBanner = signal<AdminBannerState | null>(null);
  readonly tournamentBanner = signal<AdminBannerState | null>(null);
  readonly catalogModalVisible = signal<boolean>(false);
  readonly selectedMapPoint = signal<MapCoordinates | null>(null);
  readonly mapModalVisible = signal<boolean>(false);
  readonly mapModalSubmitting = signal<boolean>(false);
  readonly mapModalError = signal<string>('');

  readonly modalDisciplines = computed<VenueModalDisciplineOption[]>(() =>
    this.adminService.disciplines().map((d) => ({
      id: d.id,
      name: d.name,
    })),
  );

  readonly venueMarkers = computed<MapVenueMarker[]>(() =>
    this.adminService.venues().map((v) => ({
      id: v.id,
      title: v.name,
      subtitle: `${v.city} · ${v.neighborhood}`,
      territoryLabel: v.territory_type ?? 'urbano',
      lat: Number(v.latitude),
      lng: Number(v.longitude),
    })),
  );

  readonly hasPublishedItems = computed(
    () =>
      this.adminService.courts().length > 0 ||
      this.adminService.tournaments().length > 0,
  );

  readonly catalogSummary = computed(() => {
    this.adminService.courts();
    this.adminService.tournaments();
    return this.adminService.getCatalogSummary();
  });

  readonly courtForm = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    discipline: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    venue: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    schedule: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    hourlyRate: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        PanelAdminService.positiveNumberValidator(),
      ],
    }),
  });

  readonly tournamentForm = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    discipline: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    eventDate: new FormControl<Date | string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        PanelAdminService.futureDateValidator(),
      ],
    }),
    prize: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    slots: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        PanelAdminService.integerRangeValidator(
          PANEL_ADMIN_LIMITS.minSlots,
          PANEL_ADMIN_LIMITS.maxSlots,
        ),
      ],
    }),
  });

  constructor() {
    void this.initCatalog();
  }

  private async initCatalog(): Promise<void> {
    try {
      await this.adminService.loadCatalog();
      const firstDiscipline = this.adminService.disciplines()[0]?.name ?? '';
      if (firstDiscipline) {
        if (!this.courtForm.controls.discipline.value) {
          this.courtForm.controls.discipline.setValue(firstDiscipline);
        }
        if (!this.tournamentForm.controls.discipline.value) {
          this.tournamentForm.controls.discipline.setValue(firstDiscipline);
        }
      }
    } catch {
      // Mantiene señales vacías sin datos mock
    }
  }

  async onSaveCourt(): Promise<void> {
    if (this.courtForm.invalid) {
      this.courtForm.markAllAsTouched();
      return;
    }

    const raw = this.courtForm.getRawValue();
    const result = await this.adminService.registerCourt({
      name: raw.name,
      discipline: raw.discipline,
      venue: raw.venue,
      schedule: raw.schedule,
      hourlyRate: Number(raw.hourlyRate),
    });

    this.courtBanner.set(result.banner);

    if (result.ok) {
      this.courtForm.reset({
        name: '',
        discipline: raw.discipline,
        venue: '',
        schedule: '',
        hourlyRate: '',
      });
    }
  }

  async onPublishTournament(): Promise<void> {
    if (this.tournamentForm.invalid) {
      this.tournamentForm.markAllAsTouched();
      return;
    }

    const raw = this.tournamentForm.getRawValue();
    const result = await this.adminService.publishTournament({
      name: raw.name,
      discipline: raw.discipline,
      eventDate: raw.eventDate,
      prize: raw.prize,
      slots: Number(raw.slots),
    });

    this.tournamentBanner.set(result.banner);

    if (result.ok) {
      this.tournamentForm.reset({
        name: '',
        discipline: raw.discipline,
        eventDate: '',
        prize: '',
        slots: '',
      });
    }
  }

  openCatalogModal(): void {
    this.catalogModalVisible.set(true);
  }

  onMapPointSelected(coords: MapCoordinates): void {
    this.selectedMapPoint.set(coords);
    this.mapModalError.set('');
    this.mapModalVisible.set(true);
  }

  async onMapModalSaved(payload: VenueCourtModalSubmitPayload): Promise<void> {
    this.mapModalSubmitting.set(true);
    this.mapModalError.set('');
    try {
      const result = await this.adminService.registerCourtFromMap(payload);
      if (result.ok) {
        this.courtBanner.set(result.banner);
        this.mapModalVisible.set(false);
      } else {
        this.mapModalError.set(result.banner.title);
      }
    } finally {
      this.mapModalSubmitting.set(false);
    }
  }

  onMapModalClosed(): void {
    this.mapModalVisible.set(false);
    this.mapModalError.set('');
  }

  onCatalogConfirm(): void {
    this.catalogModalVisible.set(false);
    void this.router.navigate(['/explorar']);
  }

  onCatalogClose(): void {
    this.catalogModalVisible.set(false);
  }

  onNavigate(route: string): void {
    if (route === '/') {
      void this.router.navigate(['/auth']);
      return;
    }
    if (route === '/explorar') {
      void this.router.navigate(['/explorar']);
      return;
    }
    if (route === '/reservas') {
      void this.router.navigate(['/reservas']);
      return;
    }
    if (route === '/perfil') {
      void this.router.navigate(['/admin']);
    }
  }
}
