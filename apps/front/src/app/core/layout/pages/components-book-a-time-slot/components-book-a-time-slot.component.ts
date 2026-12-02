import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  BOOKING_COLORS,
  BOOKING_ERROR_MAPS,
  BOOKING_TEXTS,
  BOOKING_VENUES,
} from './consts/components-book-a-time-slot.const';
import type { BookingBannerState } from './interfaz/components-book-a-time-slot.interfaz';
import { ComponentsBookATimeSlotService } from './services/components-book-a-time-slot.service';

/**
 * Página Reservar un horario (HU-10: disponibilidad, bloqueo de fechas pasadas,
 * prevención de colisiones y resumen de reserva).
 */
@Component({
  selector: 'app-components-book-a-time-slot',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppSidebarNav,
    AppFormField,
    AppSlotGrid,
    AppStatusBanner,
    AppButton,
    AppBottomNav,
  ],
  templateUrl: './components-book-a-time-slot.component.html',
  styleUrl: './components-book-a-time-slot.component.css',
  providers: [ComponentsBookATimeSlotService],
})
export class ComponentsBookATimeSlotComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly bookingService = inject(ComponentsBookATimeSlotService);

  protected readonly texts = BOOKING_TEXTS;
  protected readonly colors = BOOKING_COLORS;
  protected readonly errorMaps = BOOKING_ERROR_MAPS;
  protected readonly todayIso = this.bookingService.getTodayIso();
  protected readonly venueOptions = BOOKING_VENUES.map((v) => ({
    label: v.label,
    value: v.id,
  }));

  readonly selectedSlotView = signal<string>(
    this.bookingService.selectedSlot(),
  );
  readonly collisionBanner = signal<BookingBannerState | null>(null);
  readonly confirmBanner = signal<BookingBannerState | null>(null);

  readonly bookingForm = new FormGroup({
    venueId: new FormControl<string>(this.bookingService.selectedVenueId(), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    bookingDate: new FormControl<Date | string>(
      this.bookingService.selectedDate(),
      {
        nonNullable: true,
        validators: [
          Validators.required,
          ComponentsBookATimeSlotService.notPastDateValidator(),
        ],
      },
    ),
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const courtId = params.get('courtId');
      if (courtId) {
        this.bookingService.selectVenue(courtId);
        this.bookingForm.controls.venueId.setValue(
          this.bookingService.selectedVenueId(),
          { emitEvent: false },
        );
        this.selectedSlotView.set(this.bookingService.selectedSlot());
      }
    });

    this.bookingForm.controls.venueId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((venueId) => {
        this.bookingService.selectVenue(venueId);
        this.selectedSlotView.set(this.bookingService.selectedSlot());
        this.collisionBanner.set(null);
        this.confirmBanner.set(null);
      });

    this.bookingForm.controls.bookingDate.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((dateValue) => {
        this.bookingService.setDate(dateValue);
        this.collisionBanner.set(null);
        this.confirmBanner.set(null);
      });
  }

  onSlotSelect(value: unknown): void {
    const hour = String(value ?? '');
    const result = this.bookingService.selectSlot(hour);
    this.collisionBanner.set(result.collisionBanner);
    this.confirmBanner.set(null);

    if (result.accepted) {
      this.selectedSlotView.set(hour);
    } else {
      this.selectedSlotView.set(hour);
      queueMicrotask(() =>
        this.selectedSlotView.set(this.bookingService.selectedSlot()),
      );
    }
  }

  onConfirmBooking(): void {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const result = this.bookingService.confirmBooking();
    if (result.collision) {
      this.collisionBanner.set(result.banner);
      return;
    }

    this.confirmBanner.set(result.banner);
    if (result.ok) {
      const nextFree =
        this.bookingService
          .slots()
          .find((s) => !s.disabled && s.value !== '22:00')?.value ?? '';
      this.bookingService.selectedSlot.set(nextFree);
      this.selectedSlotView.set(nextFree);
    }
  }

  goBack(): void {
    void this.router.navigate(['/reservas']);
  }

  goToReservations(): void {
    void this.router.navigate(['/reservas']);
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
