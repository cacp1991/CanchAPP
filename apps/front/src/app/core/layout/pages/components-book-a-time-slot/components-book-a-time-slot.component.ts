import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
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
} from './consts/components-book-a-time-slot.const';
import type { BookingBannerState } from './interfaz/components-book-a-time-slot.interfaz';
import { ComponentsBookATimeSlotService } from './services/components-book-a-time-slot.service';

/**
 * Página Reservar un horario conectada al backend NestJS (HU-10).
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
  private readonly sessionService = inject(SessionService, { optional: true });
  protected readonly bookingService = inject(ComponentsBookATimeSlotService);

  protected readonly texts = BOOKING_TEXTS;
  protected readonly colors = BOOKING_COLORS;
  protected readonly errorMaps = BOOKING_ERROR_MAPS;
  protected readonly todayIso = this.bookingService.getTodayIso();

  readonly venueOptions = computed(() =>
    this.bookingService.venues().map((v) => ({
      label: v.label,
      value: v.id,
    })),
  );

  readonly selectedSlotView = signal<string>(
    this.bookingService.selectedSlot(),
  );
  readonly collisionBanner = signal<BookingBannerState | null>(null);
  readonly confirmBanner = signal<BookingBannerState | null>(null);
  readonly isAdmin = computed(() => this.sessionService?.isAdmin() ?? false);

  readonly bookingForm = new FormGroup({
    venueId: new FormControl<string>('', {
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

  readonly loadingVenues = signal<boolean>(true);
  readonly loadingSlots = signal<boolean>(false);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const courtId = params.get('courtId') ?? undefined;
      void this.initVenues(courtId);
    });

    this.bookingForm.controls.venueId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((venueId) => {
        if (!venueId) return;
        this.bookingService.selectVenue(venueId);
        void this.refreshSlots(venueId, this.bookingService.selectedDateIso());
        this.selectedSlotView.set(this.bookingService.selectedSlot());
        this.collisionBanner.set(null);
        this.confirmBanner.set(null);
      });

    this.bookingForm.controls.bookingDate.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((dateValue) => {
        this.bookingService.setDate(dateValue);
        void this.refreshSlots(
          this.bookingService.selectedVenueId(),
          this.bookingService.selectedDateIso(),
        );
        this.collisionBanner.set(null);
        this.confirmBanner.set(null);
      });
  }

  private async refreshSlots(venueId: string, dateIso: string): Promise<void> {
    this.loadingSlots.set(true);
    try {
      await this.bookingService.loadOccupiedSlots(venueId, dateIso);
      this.selectedSlotView.set(this.bookingService.selectedSlot());
    } finally {
      this.loadingSlots.set(false);
    }
  }

  private async initVenues(preselectedCourtId?: string): Promise<void> {
    this.loadingVenues.set(true);
    try {
      await this.bookingService.loadVenuesAndCourts(preselectedCourtId);
      this.bookingForm.controls.venueId.setValue(
        this.bookingService.selectedVenueId(),
        { emitEvent: false },
      );
      this.selectedSlotView.set(this.bookingService.selectedSlot());
    } catch {
      // Silencioso si no hay conexión aún; el resumen muestra estado vacío sin mocks
    } finally {
      this.loadingVenues.set(false);
    }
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

  async onConfirmBooking(): Promise<void> {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const result = await this.bookingService.confirmBooking();
    if (result.collision) {
      this.collisionBanner.set(result.banner);
      return;
    }

    this.confirmBanner.set(result.banner);
    if (result.ok) {
      this.selectedSlotView.set(this.bookingService.selectedSlot());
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
      void this.router.navigate([
        this.sessionService?.isAuthenticated() ? '/explorar' : '/auth',
      ]);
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
      void this.router.navigate([this.isAdmin() ? '/admin' : '/explorar']);
    }
  }
}
