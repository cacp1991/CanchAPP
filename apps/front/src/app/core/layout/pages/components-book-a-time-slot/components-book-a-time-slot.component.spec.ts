import '@angular/compiler';
import { describe, it, expect, beforeEach } from 'vitest';
import { FormControl } from '@angular/forms';
import {
  BOOKING_COLLISION_SIMULATED_HOUR,
  BOOKING_TEXTS,
  BOOKING_VENUES,
} from './consts/components-book-a-time-slot.const';
import { ComponentsBookATimeSlotService } from './services/components-book-a-time-slot.service';

describe('ComponentsBookATimeSlotService (HU-10)', () => {
  let service: ComponentsBookATimeSlotService;

  beforeEach(() => {
    service = new ComponentsBookATimeSlotService();
  });

  it('should expose 7 time slots with 16:00 and 20:00 occupied initially (CA-10.1)', () => {
    const slots = service.slots();
    expect(slots).toHaveLength(7);

    const slot16 = slots.find((s) => s.value === '16:00');
    const slot20 = slots.find((s) => s.value === '20:00');
    const slot19 = slots.find((s) => s.value === '19:00');

    expect(slot16?.disabled).toBe(true);
    expect(slot20?.disabled).toBe(true);
    expect(slot19?.disabled).toBe(false);
  });

  it('should block past dates via notPastDateValidator (CA-10.2)', () => {
    const ref = new Date(2026, 11, 1);
    const validator = ComponentsBookATimeSlotService.notPastDateValidator(ref);

    expect(validator(new FormControl(new Date(2026, 10, 30)))).toEqual({
      pastDate: true,
    });
    expect(validator(new FormControl(new Date(2026, 11, 1)))).toBeNull();
    expect(validator(new FormControl(new Date(2026, 11, 5)))).toBeNull();
  });

  it('should emit collision warning when selecting 22:00 (CA-10.3)', () => {
    const res = service.selectSlot(BOOKING_COLLISION_SIMULATED_HOUR);
    expect(res.accepted).toBe(false);
    expect(res.collisionBanner?.title).toBe(BOOKING_TEXTS.collisionTitle);
    expect(service.selectedSlot()).toBe('19:00');
  });

  it('should compute reservation summary with venue, court and formatted price (CA-10.4)', () => {
    const summary = service.summary();
    expect(summary.venue).toBe('Pádel Club Zona T');
    expect(summary.court).toBe('Cancha 2 Cubierta');
    expect(summary.time).toBe('19:00');
    expect(summary.priceFormatted).toBe('$ 90.000');
  });

  it('should confirm booking, emit CA-10.5 banner and lock slot against duplicates', () => {
    const confirm = service.confirmBooking();
    expect(confirm.ok).toBe(true);
    expect(confirm.banner.title).toBe(BOOKING_TEXTS.confirmedTitle);
    expect(confirm.banner.actionLabel).toBe(BOOKING_TEXTS.viewMyReservations);

    const slot19After = service.slots().find((s) => s.value === '19:00');
    expect(slot19After?.disabled).toBe(true);

    const secondAttempt = service.confirmBooking();
    expect(secondAttempt.ok).toBe(false);
    expect(secondAttempt.collision).toBe(true);
  });

  it('should update summary price when switching venues', () => {
    service.selectVenue(BOOKING_VENUES[1].id);
    expect(service.summary().venue).toBe('Golazo F5 Chicó');
    expect(service.summary().priceFormatted).toBe('$ 120.000');
  });
});
