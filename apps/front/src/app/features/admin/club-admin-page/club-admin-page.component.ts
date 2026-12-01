import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../../core/services/catalog.service';
import { CommunityService } from '../../../core/services/community.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import {
  integerRangeValidator,
  positiveNumberValidator,
  strictFutureDateValidator,
} from '../../../shared/utils/validators';

function getTomorrowIso(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

@Component({
  selector: 'app-club-admin-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  templateUrl: './club-admin-page.component.html',
  styleUrl: './club-admin-page.component.css',
})
export class ClubAdminPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly catalogService = inject(CatalogService);
  private readonly communityService = inject(CommunityService);
  private readonly toastService = inject(ToastService);

  protected readonly tomorrowIso = getTomorrowIso();
  protected readonly courtSubmitted = signal(false);
  protected readonly courtError = signal<string | null>(null);
  protected readonly courtSavedMessage = signal<string | null>(null);

  protected readonly tournamentSubmitted = signal(false);
  protected readonly tournamentSavedMessage = signal<string | null>(null);

  protected readonly courtForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    disciplineId: ['padel', [Validators.required]],
    venueName: ['Pádel Club Zona T', [Validators.required]],
    schedule: ['06:00 - 23:00', [Validators.required]],
    pricePerHour: [95000, [Validators.required, positiveNumberValidator()]],
  });

  protected readonly tournamentForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    disciplineId: ['futbol', [Validators.required]],
    isoDate: [
      this.tomorrowIso,
      [Validators.required, strictFutureDateValidator()],
    ],
    venueName: ['Golazo F5 Chicó', [Validators.required]],
    prize: [4000000, [Validators.required, positiveNumberValidator()]],
    spots: [16, [Validators.required, integerRangeValidator(2, 64)]],
  });

  protected saveCourt(): void {
    this.courtSubmitted.set(true);
    this.courtError.set(null);
    this.courtSavedMessage.set(null);

    if (this.courtForm.invalid) {
      this.courtForm.markAllAsTouched();
      return;
    }

    const raw = this.courtForm.getRawValue();
    const result = this.catalogService.addCourt({
      name: raw.name,
      disciplineId: raw.disciplineId,
      venueName: raw.venueName,
      schedule: raw.schedule,
      pricePerHour: Number(raw.pricePerHour),
    });

    if (!result.ok) {
      this.courtError.set(result.message);
      return;
    }

    this.courtSavedMessage.set(result.message);
    this.toastService.show(result.message, 'success');
    this.courtForm.controls.name.reset('');
    this.courtSubmitted.set(false);
  }

  protected publishTournament(): void {
    this.tournamentSubmitted.set(true);
    this.tournamentSavedMessage.set(null);

    if (this.tournamentForm.invalid) {
      this.tournamentForm.markAllAsTouched();
      return;
    }

    const raw = this.tournamentForm.getRawValue();
    this.communityService.createTournament({
      name: raw.name,
      disciplineId: raw.disciplineId,
      disciplineName: this.catalogService.getDisciplineName(raw.disciplineId),
      isoDate: raw.isoDate,
      venueName: raw.venueName,
      prize: Number(raw.prize),
      spots: Number(raw.spots),
    });

    const msg =
      'Torneo publicado en la sección Torneos con sus cupos disponibles.';
    this.tournamentSavedMessage.set(msg);
    this.toastService.show('Torneo publicado con éxito', 'success');
    this.tournamentForm.controls.name.reset('');
    this.tournamentSubmitted.set(false);
  }

  protected showCourtError(
    field: 'name' | 'disciplineId' | 'venueName' | 'schedule' | 'pricePerHour',
  ): boolean {
    const ctrl = this.courtForm.controls[field];
    return ctrl.invalid && (ctrl.touched || this.courtSubmitted());
  }

  protected showTournamentError(
    field:
      'name' | 'disciplineId' | 'isoDate' | 'venueName' | 'prize' | 'spots',
  ): boolean {
    const ctrl = this.tournamentForm.controls[field];
    return ctrl.invalid && (ctrl.touched || this.tournamentSubmitted());
  }
}
