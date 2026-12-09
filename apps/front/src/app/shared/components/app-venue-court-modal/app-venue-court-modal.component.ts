import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MAPBOX_ACCESS_TOKEN } from '../../../core/api/consts/api.const';
import type { ApiTerritoryType } from '../../../core/api/interfaz/api.interfaz';
import type { MapCoordinates } from '../app-mapbox-picker/interfaz/app-mapbox-picker.interfaz';
import { AppButton } from '../app-button/app-button.component';
import { AppFormField } from '../app-form-field/app-form-field.component';
import { AppStatusBanner } from '../app-status-banner/app-status-banner.component';
import {
  VENUE_COURT_MODAL_TEXTS,
  VENUE_TERRITORY_OPTIONS,
} from './consts/app-venue-court-modal.const';
import type {
  VenueCourtModalSubmitPayload,
  VenueModalDisciplineOption,
} from './interfaz/app-venue-court-modal.interfaz';
import { AppVenueCourtModalService } from './services/app-venue-court-modal.service';

@Component({
  selector: 'app-venue-court-modal',
  standalone: true,
  imports: [ReactiveFormsModule, AppFormField, AppButton, AppStatusBanner],
  templateUrl: './app-venue-court-modal.component.html',
  styleUrl: './app-venue-court-modal.component.css',
  providers: [AppVenueCourtModalService],
})
export class AppVenueCourtModal {
  private readonly modalService = inject(AppVenueCourtModalService);
  private readonly injectedToken = inject(MAPBOX_ACCESS_TOKEN, {
    optional: true,
  });

  protected readonly texts = VENUE_COURT_MODAL_TEXTS;
  protected readonly territoryOptions = VENUE_TERRITORY_OPTIONS;

  readonly visible = model<boolean>(false);
  readonly point = input<MapCoordinates | null>(null);
  readonly disciplines = input<VenueModalDisciplineOption[]>([]);
  readonly mapboxToken = input<string>('');
  readonly submitting = input<boolean>(false);
  readonly errorMessage = input<string>('');

  readonly saved = output<VenueCourtModalSubmitPayload>();
  readonly closed = output<void>();

  private generationSeq = 0;
  readonly geocodedFromMapbox = signal<boolean>(false);
  readonly formInvalidBanner = signal<string>('');

  readonly disciplineOptions = computed(() =>
    this.disciplines().map((d) => ({ label: d.name, value: d.id })),
  );

  readonly form = new FormGroup({
    venueName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    territoryType: new FormControl<ApiTerritoryType>('ciudad', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    department: new FormControl<string>('', { nonNullable: true }),
    city: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    neighborhood: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    address: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    disciplineId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    courtName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    openTime: new FormControl<string>('07:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    closeTime: new FormControl<string>('22:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    hourlyRateCop: new FormControl<string>('90000', {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  constructor() {
    effect(() => {
      const isVisible = this.visible();
      const currentPoint = this.point();
      if (isVisible && currentPoint) {
        untracked(() => {
          void this.populateForPoint(currentPoint);
        });
      }
    });
  }

  async populateForPoint(
    currentPoint: MapCoordinates,
    rotationOffset = 0,
  ): Promise<void> {
    const nextSeq = ++this.generationSeq;
    this.formInvalidBanner.set('');

    const baseDraft = this.modalService.generateMockDataForPoint(
      currentPoint,
      this.disciplines(),
      nextSeq,
      rotationOffset,
    );
    const token =
      this.mapboxToken().trim() || (this.injectedToken ?? '').trim();
    const { draft, geocoded } = await this.modalService.enrichWithMapboxGeocode(
      baseDraft,
      token,
    );

    this.geocodedFromMapbox.set(geocoded);
    this.form.reset({
      venueName: draft.venueName,
      territoryType: draft.territoryType,
      department: draft.department,
      city: draft.city,
      neighborhood: draft.neighborhood,
      address: draft.address,
      disciplineId: draft.disciplineId,
      courtName: draft.courtName,
      openTime: draft.openTime,
      closeTime: draft.closeTime,
      hourlyRateCop: String(draft.hourlyRateCop),
    });
  }

  regenerateMock(): void {
    const currentPoint = this.point();
    if (!currentPoint) return;
    void this.populateForPoint(currentPoint, this.generationSeq);
  }

  submit(): void {
    const currentPoint = this.point();
    if (!currentPoint) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formInvalidBanner.set(
        'Completa todos los campos obligatorios antes de guardar.',
      );
      return;
    }

    const raw = this.form.getRawValue();
    const rate = Number(raw.hourlyRateCop);
    if (!Number.isFinite(rate) || rate <= 0) {
      this.formInvalidBanner.set('La tarifa por hora debe ser mayor a cero.');
      return;
    }
    if (raw.openTime >= raw.closeTime) {
      this.formInvalidBanner.set(
        'La hora de apertura debe ser menor que la hora de cierre.',
      );
      return;
    }

    this.formInvalidBanner.set('');
    this.saved.emit({
      point: currentPoint,
      venueName: raw.venueName.trim(),
      territoryType: raw.territoryType,
      department: raw.department.trim(),
      city: raw.city.trim(),
      neighborhood: raw.neighborhood.trim(),
      address: raw.address.trim(),
      latitude: Number(currentPoint.lat.toFixed(6)),
      longitude: Number(currentPoint.lng.toFixed(6)),
      disciplineId: raw.disciplineId,
      courtName: raw.courtName.trim(),
      openTime: raw.openTime.trim(),
      closeTime: raw.closeTime.trim(),
      hourlyRateCop: rate,
      isMockData: true,
    });
  }

  close(): void {
    this.visible.set(false);
    this.closed.emit();
  }

  onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }
}
