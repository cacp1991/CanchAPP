import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import { MY_RESERVATIONS_TEXTS } from './consts/components-my-reservations.const';
import { ComponentsMyReservationsService } from './services/components-my-reservations.service';

describe('ComponentsMyReservationsService (HU-11, API connected)', () => {
  let apiMock: {
    getReservations: ReturnType<typeof vi.fn>;
    getCourts: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getDisciplines: ReturnType<typeof vi.fn>;
    cancelReservation: ReturnType<typeof vi.fn>;
    getPayments: ReturnType<typeof vi.fn>;
    createPayment: ReturnType<typeof vi.fn>;
    markPaymentAsPaid: ReturnType<typeof vi.fn>;
  };
  let sessionService: SessionService;
  let service: ComponentsMyReservationsService;

  beforeEach(() => {
    const farDate = new Date(Date.now() + 3 * 86400_000)
      .toISOString()
      .slice(0, 10);
    const soonDateTime = new Date(Date.now() + 30 * 60_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const soonDate = `${soonDateTime.getFullYear()}-${pad(soonDateTime.getMonth() + 1)}-${pad(soonDateTime.getDate())}`;
    const soonTime = `${pad(soonDateTime.getHours())}:${pad(soonDateTime.getMinutes())}`;

    apiMock = {
      getReservations: vi.fn(() =>
        of([
          {
            id: 'res-far-uuid',
            code: 'RES-902',
            user_id: 'user-uuid-1',
            court_id: 'c1',
            booking_date: farDate,
            start_time: '20:00:00',
            end_time: '21:00:00',
            total_cop: 120000,
            status: 'Pendiente de pago',
            cancelled_at: null,
            created_at: '',
          },
          {
            id: 'res-soon-uuid',
            code: 'RES-903',
            user_id: 'user-uuid-1',
            court_id: 'c1',
            booking_date: soonDate,
            start_time: soonTime,
            end_time: '23:00:00',
            total_cop: 85000,
            status: 'Confirmada',
            cancelled_at: null,
            created_at: '',
          },
        ]),
      ),
      getCourts: vi.fn(() =>
        of([
          {
            id: 'c1',
            venue_id: 'v1',
            discipline_id: 'd1',
            name: 'Cancha 1',
            open_time: '08:00',
            close_time: '23:00',
            hourly_rate_cop: 90000,
            is_active: true,
            created_at: '',
          },
        ]),
      ),
      getVenues: vi.fn(() =>
        of([
          {
            id: 'v1',
            admin_user_id: 'a1',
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
      getDisciplines: vi.fn(() =>
        of([
          {
            id: 'd1',
            slug: 'futbol',
            name: 'Fútbol',
            icon: '⚽',
            image_url: '',
            display_order: 1,
            is_active: true,
          },
        ]),
      ),
      cancelReservation: vi.fn((id: string) => of({ id, status: 'Cancelada' })),
      getPayments: vi.fn(() =>
        of([
          {
            id: 'pay-pending-1',
            reservation_id: 'res-far-uuid',
            amount_cop: 120000,
            status: 'Pendiente',
          },
        ]),
      ),
      createPayment: vi.fn((payload: Record<string, unknown>) =>
        of({ id: 'pay-created-1', ...payload }),
      ),
      markPaymentAsPaid: vi.fn((id: string) => of({ id, status: 'Pagado' })),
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
      () => new ComponentsMyReservationsService(),
    );
  });

  it('should load real reservations from backend without initial mock data', async () => {
    expect(service.reservations()).toHaveLength(0);
    await service.loadReservations();
    expect(service.reservations()).toHaveLength(2);
    expect(service.reservations().map((r) => r.code)).toEqual([
      'RES-902',
      'RES-903',
    ]);
  });

  it('should format COP currency and enforce 2-hour cancellation rule (CA-11.3)', async () => {
    expect(service.formatPriceCop(90000)).toBe('$ 90.000');
    await service.loadReservations();

    const far = service.reservations().find((r) => r.id === 'res-far-uuid');
    const soon = service.reservations().find((r) => r.id === 'res-soon-uuid');
    expect(far && service.canCancel(far)).toBe(true);
    expect(soon && service.canCancel(soon)).toBe(false);
  });

  it('should cancel eligible reservation via PATCH /api/reservations/:id/cancel (CA-11.4)', async () => {
    await service.loadReservations();
    const result = await service.cancelReservation('res-far-uuid');
    expect(result.ok).toBe(true);
    expect(result.banner.title).toContain(
      MY_RESERVATIONS_TEXTS.cancelSuccessTitle,
    );
    expect(apiMock.cancelReservation).toHaveBeenCalledWith('res-far-uuid');

    const rejected = await service.cancelReservation('res-soon-uuid');
    expect(rejected.ok).toBe(false);
    expect(rejected.banner.title).toBe(
      MY_RESERVATIONS_TEXTS.cancelBlockedTitle,
    );
  });

  it('should filter reservations by status and compute counts', async () => {
    await service.loadReservations();
    expect(service.counts()).toEqual({
      total: 2,
      confirmed: 1,
      pending: 1,
      cancelled: 0,
    });

    service.activeFilter.set('Confirmada');
    expect(service.filteredReservations()).toHaveLength(1);
  });

  it('should pay a pending reservation and update its status to Confirmada', async () => {
    await service.loadReservations();
    const pending = service.reservations().find((r) => r.id === 'res-far-uuid');
    expect(pending && service.canPay(pending)).toBe(true);
    expect(pending?.city).toBe('Bogotá');

    const res = await service.payReservation('res-far-uuid');
    expect(res.ok).toBe(true);
    expect(apiMock.markPaymentAsPaid).toHaveBeenCalledWith(
      'pay-pending-1',
      expect.stringMatching(/^WEB-/),
    );
    expect(service.counts().confirmed).toBe(2);
    expect(service.counts().pending).toBe(0);
  });
});
