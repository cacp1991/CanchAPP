import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { FormControl } from '@angular/forms';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { BOOKING_TEXTS } from './consts/components-book-a-time-slot.const';
import { ComponentsBookATimeSlotService } from './services/components-book-a-time-slot.service';

describe('ComponentsBookATimeSlotService (HU-10, API connected)', () => {
  let apiMock: {
    getCourts: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getReservations: ReturnType<typeof vi.fn>;
    createReservation: ReturnType<typeof vi.fn>;
    createPayment: ReturnType<typeof vi.fn>;
  };
  let sessionService: SessionService;
  let service: ComponentsBookATimeSlotService;

  beforeEach(() => {
    apiMock = {
      getCourts: vi.fn(() =>
        of([
          {
            id: 'court-uuid-1',
            venue_id: 'venue-uuid-1',
            discipline_id: 'disc-uuid-1',
            name: 'Cancha 2 Cubierta',
            open_time: '16:00',
            close_time: '23:00',
            hourly_rate_cop: 90000,
            is_active: true,
            created_at: '',
          },
          {
            id: 'court-uuid-2',
            venue_id: 'venue-uuid-2',
            discipline_id: 'disc-uuid-2',
            name: 'Cancha Sintética Norte',
            open_time: '16:00',
            close_time: '23:00',
            hourly_rate_cop: 120000,
            is_active: true,
            created_at: '',
          },
        ]),
      ),
      getVenues: vi.fn(() =>
        of([
          {
            id: 'venue-uuid-1',
            admin_user_id: 'a-1',
            name: 'Pádel Club Zona T',
            neighborhood: 'Zona T',
            city: 'Bogotá',
            address: 'Cll 82',
            latitude: 4.66,
            longitude: -74.05,
            created_at: '',
          },
          {
            id: 'venue-uuid-2',
            admin_user_id: 'a-1',
            name: 'Golazo F5 Chicó',
            neighborhood: 'Chicó',
            city: 'Bogotá',
            address: 'Cll 94',
            latitude: 4.68,
            longitude: -74.04,
            created_at: '',
          },
        ]),
      ),
      getReservations: vi.fn(() =>
        of([{ id: 'r1', start_time: '16:00:00', status: 'Confirmada' }]),
      ),
      createReservation: vi.fn(() =>
        of({
          id: 'res-new-uuid',
          code: 'RES-777777',
          status: 'Pendiente de pago',
        }),
      ),
      createPayment: vi.fn(() => of({ id: 'pay-uuid-1' })),
    };

    sessionService = new SessionService();
    sessionService.login({
      id: 'user-uuid-1',
      fullName: 'Jugador',
      email: 'jugador@canchapp.co',
      role: 'deportista',
    });

    const injector = Injector.create({
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: SessionService, useValue: sessionService },
      ],
    });
    service = runInInjectionContext(
      injector,
      () => new ComponentsBookATimeSlotService(),
    );
  });

  it('should load real courts and occupied reservations from backend (CA-10.1)', async () => {
    await service.loadVenuesAndCourts();
    const slots = service.slots();
    expect(slots).toHaveLength(7);
    expect(slots.find((s) => s.value === '16:00')?.disabled).toBe(true);
    expect(slots.find((s) => s.value === '17:00')?.disabled).toBe(false);
  });

  it('should block past dates via notPastDateValidator (CA-10.2)', () => {
    const ref = new Date(2026, 11, 1);
    const validator = ComponentsBookATimeSlotService.notPastDateValidator(ref);

    expect(validator(new FormControl(new Date(2026, 10, 30)))).toEqual({
      pastDate: true,
    });
    expect(validator(new FormControl(new Date(2026, 11, 1)))).toBeNull();
  });

  it('should emit collision warning when selecting an occupied slot (CA-10.3)', async () => {
    await service.loadVenuesAndCourts();
    const res = service.selectSlot('16:00');
    expect(res.accepted).toBe(false);
    expect(res.collisionBanner?.title).toBe(BOOKING_TEXTS.collisionTitle);
  });

  it('should confirm booking via POST /api/reservations + /api/payments (CA-10.4, CA-10.5)', async () => {
    await service.loadVenuesAndCourts();
    service.selectSlot('19:00');
    expect(service.summary().venue).toBe('Pádel Club Zona T');
    expect(service.summary().priceFormatted).toBe('$ 90.000');

    const confirm = await service.confirmBooking();
    expect(confirm.ok).toBe(true);
    expect(confirm.banner.title).toBe(BOOKING_TEXTS.confirmedTitle);
    expect(apiMock.createReservation).toHaveBeenCalled();
    expect(apiMock.createPayment).toHaveBeenCalled();
  });

  it('should update summary price when switching venues', async () => {
    await service.loadVenuesAndCourts();
    service.selectVenue('court-uuid-2');
    expect(service.summary().venue).toBe('Golazo F5 Chicó');
    expect(service.summary().priceFormatted).toBe('$ 120.000');
  });
});
