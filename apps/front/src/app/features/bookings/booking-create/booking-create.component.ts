import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BookingService } from '../../../core/services/booking.service';
import { CatalogService } from '../../../core/services/catalog.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { CopCurrencyPipe } from '../../../shared/pipes/cop-currency.pipe';
import {
  futureOrTodayDateValidator,
  getTodayIsoDate,
} from '../../../shared/utils/validators';

@Component({
  selector: 'app-booking-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, CopCurrencyPipe],
  templateUrl: './booking-create.component.html',
  styleUrl: './booking-create.component.css',
})
export class BookingCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  protected readonly catalogService = inject(CatalogService);
  private readonly bookingService = inject(BookingService);
  private readonly toastService = inject(ToastService);

  protected readonly todayIso = getTodayIsoDate();
  protected readonly selectedCourtId = signal<string>('court-1');
  protected readonly selectedDate = signal<string>(this.todayIso);
  protected readonly selectedTime = signal<string | null>('19:00');
  protected readonly collisionError = signal<string | null>(null);
  protected readonly confirmedSuccess = signal<boolean>(false);
  protected readonly submitted = signal<boolean>(false);

  protected readonly bookingForm = this.fb.nonNullable.group({
    courtId: ['court-1', [Validators.required]],
    date: [this.todayIso, [Validators.required, futureOrTodayDateValidator()]],
  });

  protected readonly selectedCourt = computed(() => {
    const courts = this.catalogService.courts();
    return (
      courts.find((item) => item.id === this.selectedCourtId()) ?? courts[0]
    );
  });

  protected readonly slots = computed(() =>
    this.bookingService.getSlotsForCourtAndDate(
      this.selectedCourtId(),
      this.selectedDate(),
    ),
  );

  ngOnInit(): void {
    const queryCourtId = this.route.snapshot.queryParamMap.get('courtId');
    const courts = this.catalogService.courts();
    if (queryCourtId && courts.some((c) => c.id === queryCourtId)) {
      this.selectedCourtId.set(queryCourtId);
      this.bookingForm.controls.courtId.setValue(queryCourtId);
    } else if (courts.length > 0) {
      this.selectedCourtId.set(courts[0].id);
      this.bookingForm.controls.courtId.setValue(courts[0].id);
    }

    this.bookingForm.controls.courtId.valueChanges.subscribe((value) => {
      this.selectedCourtId.set(value);
      this.selectedTime.set(null);
      this.collisionError.set(null);
      this.confirmedSuccess.set(false);
    });

    this.bookingForm.controls.date.valueChanges.subscribe((value) => {
      this.selectedDate.set(value);
      this.selectedTime.set(null);
      this.collisionError.set(null);
      this.confirmedSuccess.set(false);
    });
  }

  protected selectSlot(time: string, available: boolean): void {
    if (!available) {
      return;
    }
    this.selectedTime.set(time);
    this.collisionError.set(null);
    this.confirmedSuccess.set(false);
  }

  protected confirmBooking(): void {
    this.submitted.set(true);
    this.collisionError.set(null);
    this.confirmedSuccess.set(false);

    if (this.bookingForm.invalid || !this.selectedTime()) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    if (!this.authService.requireAuthOrPrompt()) {
      return;
    }

    const court = this.selectedCourt();
    const time = this.selectedTime();
    if (!court || !time) {
      return;
    }

    const result = this.bookingService.createBooking(
      court,
      this.selectedDate(),
      time,
    );

    if (!result.ok) {
      this.collisionError.set(result.message);
      this.selectedTime.set(null);
      return;
    }

    this.confirmedSuccess.set(true);
    this.toastService.show(result.message, 'success');
  }

  protected showDateError(): boolean {
    const ctrl = this.bookingForm.controls.date;
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }
}
