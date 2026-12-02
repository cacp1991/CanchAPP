import '@angular/compiler';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  MY_RESERVATIONS_INITIAL_DATA,
  MY_RESERVATIONS_TEXTS,
} from './consts/components-my-reservations.const';
import { ComponentsMyReservationsService } from './services/components-my-reservations.service';

describe('ComponentsMyReservationsService (HU-11)', () => {
  let service: ComponentsMyReservationsService;

  beforeEach(() => {
    service = new ComponentsMyReservationsService();
  });

  it('should load the 4 mockup reservations (RES-901 to RES-904)', () => {
    expect(service.reservations()).toHaveLength(
      MY_RESERVATIONS_INITIAL_DATA.length,
    );
    expect(service.reservations().map((r) => r.id)).toEqual([
      'RES-901',
      'RES-902',
      'RES-903',
      'RES-904',
    ]);
  });

  it('should format COP currency with dot separators', () => {
    expect(service.formatPriceCop(90000)).toBe('$ 90.000');
    expect(service.formatPriceCop(120000)).toBe('$ 120.000');
  });

  it('should enforce the 2-hour cancellation rule (CA-11.3)', () => {
    const res902 = service.reservations().find((r) => r.id === 'RES-902');
    const res903 = service.reservations().find((r) => r.id === 'RES-903');

    expect(res902).toBeDefined();
    expect(res903).toBeDefined();
    if (!res902 || !res903) return;

    expect(service.canCancel(res902)).toBe(true);
    expect(service.canCancel(res903)).toBe(false);
  });

  it('should cancel an eligible reservation and update status to Cancelada (CA-11.4)', () => {
    const result = service.cancelReservation('RES-902');
    expect(result.ok).toBe(true);
    expect(result.banner.title).toContain(
      MY_RESERVATIONS_TEXTS.cancelSuccessTitle,
    );

    const updated = service.reservations().find((r) => r.id === 'RES-902');
    expect(updated?.status).toBe('Cancelada');
  });

  it('should reject cancellation when less than 2 hours remain (CA-11.3)', () => {
    const result = service.cancelReservation('RES-903');
    expect(result.ok).toBe(false);
    expect(result.banner.title).toBe(MY_RESERVATIONS_TEXTS.cancelBlockedTitle);
  });

  it('should filter reservations by status and compute counts', () => {
    expect(service.counts()).toEqual({
      total: 4,
      confirmed: 1,
      pending: 1,
      cancelled: 2,
    });

    service.activeFilter.set('Cancelada');
    expect(service.filteredReservations()).toHaveLength(2);
  });

  it('should add a quick reservation via createQuickReservation (+ Nueva)', () => {
    const result = service.createQuickReservation();
    expect(result.ok).toBe(true);
    expect(result.item.status).toBe('Confirmada');
    expect(service.reservations()).toHaveLength(5);
  });
});
