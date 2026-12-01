import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Booking, BookingStatus } from '../../../core/models';
import { BookingService } from '../../../core/services/booking.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { CopCurrencyPipe } from '../../../shared/pipes/cop-currency.pipe';

type StatusFilter = 'Todas' | BookingStatus;

@Component({
  selector: 'app-bookings-list',
  standalone: true,
  imports: [RouterLink, IconComponent, ModalComponent, CopCurrencyPipe],
  templateUrl: './bookings-list.component.html',
  styleUrl: './bookings-list.component.css',
})
export class BookingsListComponent {
  protected readonly bookingService = inject(BookingService);
  private readonly toastService = inject(ToastService);

  protected readonly filters: StatusFilter[] = [
    'Todas',
    'Confirmada',
    'Pendiente de pago',
    'Cancelada',
  ];

  protected readonly selectedFilter = signal<StatusFilter>('Todas');
  protected readonly bookingToCancel = signal<Booking | null>(null);

  protected readonly visibleBookings = computed(() => {
    const filter = this.selectedFilter();
    const list = this.bookingService.bookings();
    if (filter === 'Todas') {
      return list;
    }
    return list.filter((item) => item.status === filter);
  });

  protected setFilter(filter: StatusFilter): void {
    this.selectedFilter.set(filter);
  }

  protected requestCancel(booking: Booking): void {
    if (!this.bookingService.canCancel(booking)) {
      return;
    }
    this.bookingToCancel.set(booking);
  }

  protected confirmCancel(): void {
    const target = this.bookingToCancel();
    if (!target) {
      return;
    }
    const cancelled = this.bookingService.cancelBooking(target.id);
    this.bookingToCancel.set(null);
    if (cancelled) {
      this.toastService.show(
        'Reserva cancelada. La franja quedó disponible nuevamente.',
        'info',
      );
    }
  }

  protected badgeClass(status: BookingStatus): string {
    switch (status) {
      case 'Confirmada':
        return 'badge-green';
      case 'Pendiente de pago':
        return 'badge-amber';
      case 'Cancelada':
        return 'badge-red';
    }
  }
}
