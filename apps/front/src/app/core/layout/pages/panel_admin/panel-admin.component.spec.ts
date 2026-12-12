import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { FormControl } from '@angular/forms';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import {
  PANEL_ADMIN_LIMITS,
  PANEL_ADMIN_TEXTS,
} from './consts/panel-admin.const';
import { PanelAdminService } from './services/panel-admin.service';

describe('PanelAdminService & Admin rules (HU-15, HU-16, API connected)', () => {
  let apiMock: {
    getDisciplines: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getCourts: ReturnType<typeof vi.fn>;
    getTournaments: ReturnType<typeof vi.fn>;
    createVenue: ReturnType<typeof vi.fn>;
    createVenueWithCourt: ReturnType<typeof vi.fn>;
    createCourt: ReturnType<typeof vi.fn>;
    createTournament: ReturnType<typeof vi.fn>;
  };
  let sessionService: SessionService;
  let service: PanelAdminService;

  beforeEach(() => {
    apiMock = {
      getDisciplines: vi.fn(() =>
        of([
          {
            id: 'd-padel',
            slug: 'padel',
            name: 'Pádel',
            icon: '🏓',
            image_url: '',
            display_order: 1,
            is_active: true,
          },
          {
            id: 'd-futbol',
            slug: 'futbol',
            name: 'Fútbol',
            icon: '⚽',
            image_url: '',
            display_order: 2,
            is_active: true,
          },
        ]),
      ),
      getVenues: vi.fn(() =>
        of([
          {
            id: 'v-1',
            admin_user_id: 'admin-uuid',
            name: 'Pádel Club Zona T',
            neighborhood: 'Zona T',
            city: 'Bogotá',
            address: 'Cll 82',
            latitude: 4.66,
            longitude: -74.05,
            created_at: '',
          },
        ]),
      ),
      getCourts: vi.fn(() => of([])),
      getTournaments: vi.fn(() => of([])),
      createVenue: vi.fn(),
      createVenueWithCourt: vi.fn(() =>
        of({
          venue: {
            id: 'v-map-1',
            admin_user_id: 'admin-uuid',
            name: 'Arena El Hatillo #101',
            neighborhood: 'Vereda El Hatillo',
            city: 'Barbosa',
            department: 'Antioquia',
            territory_type: 'vereda',
            address: 'Km 4',
            latitude: 6.438,
            longitude: -75.331,
            is_mock_data: true,
            created_at: '',
          },
          court: {
            id: 'c-map-1',
            venue_id: 'v-map-1',
            discipline_id: 'd-futbol',
            name: 'Cancha Fútbol 7 El Hatillo 1',
            open_time: '07:00',
            close_time: '22:00',
            hourly_rate_cop: 85000,
            is_active: true,
            created_at: '',
          },
        }),
      ),
      createCourt: vi.fn(() =>
        of({
          id: 'court-uuid-1',
          venue_id: 'v-1',
          discipline_id: 'd-padel',
          name: 'Cancha 3 Cristal Panorámica',
          open_time: '06:00',
          close_time: '23:00',
          hourly_rate_cop: 95000,
          is_active: true,
          created_at: '',
        }),
      ),
      createTournament: vi.fn(() =>
        of({
          id: 'trn-uuid-1',
          created_by_admin_id: 'admin-uuid',
          venue_id: 'v-1',
          discipline_id: 'd-futbol',
          name: 'Copa Fin de Año CanchApp',
          event_date: '2026-12-30',
          prize_cop: 4000000,
          max_slots: 16,
          slots_remaining: 16,
          status: 'Abierto',
          image_url: null,
          created_at: '',
        }),
      ),
    };

    sessionService = new SessionService();
    sessionService.login({
      id: 'admin-uuid',
      fullName: 'Admin',
      email: 'admin@canchapp.co',
      role: 'admin',
    });

    const injector = Injector.create({
      providers: [
        { provide: CanchappApiService, useValue: apiMock },
        { provide: SessionService, useValue: sessionService },
      ],
    });
    service = runInInjectionContext(injector, () => new PanelAdminService());
  });

  it('should load real disciplines and venues from backend', async () => {
    await service.loadCatalog();
    expect(service.disciplines()).toHaveLength(2);
    expect(service.venues()).toHaveLength(1);
  });

  it('should register a valid court in POST /api/courts and reject duplicates (CA-15.3)', async () => {
    await service.loadCatalog();
    const result = await service.registerCourt({
      name: 'Cancha 3 Cristal Panorámica',
      discipline: 'Pádel',
      venue: 'Pádel Club Zona T',
      schedule: '06:00 - 23:00',
      hourlyRate: 95000,
    });

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(PANEL_ADMIN_TEXTS.courtSuccess);
    expect(service.courts()).toHaveLength(1);

    const duplicate = await service.registerCourt({
      name: 'cancha 3 cristal panorámica',
      discipline: 'Pádel',
      venue: 'pádel club zona t',
      schedule: '07:00 - 22:00',
      hourlyRate: 85000,
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.banner.title).toBe(PANEL_ADMIN_TEXTS.courtDuplicateError);
  });

  it('should validate positive rate, future date and slots range (CA-15.2, CA-16.2)', () => {
    const rateValidator = PanelAdminService.positiveNumberValidator();
    expect(rateValidator(new FormControl('0'))).toEqual({
      positiveNumber: true,
    });
    expect(rateValidator(new FormControl('95000'))).toBeNull();

    const dateValidator = PanelAdminService.futureDateValidator(
      new Date(2026, 11, 1),
    );
    expect(dateValidator(new FormControl(new Date(2026, 11, 1)))).toEqual({
      futureDate: true,
    });
    expect(dateValidator(new FormControl(new Date(2026, 11, 12)))).toBeNull();

    const slotsValidator = PanelAdminService.integerRangeValidator(
      PANEL_ADMIN_LIMITS.minSlots,
      PANEL_ADMIN_LIMITS.maxSlots,
    );
    expect(slotsValidator(new FormControl('1'))).toEqual({
      integerRange: true,
    });
    expect(slotsValidator(new FormControl('65'))).toEqual({
      integerRange: true,
    });
    expect(slotsValidator(new FormControl('16'))).toBeNull();
  });

  it('should publish a valid tournament via POST /api/tournaments (CA-16.3)', async () => {
    await service.loadCatalog();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 10);

    const result = await service.publishTournament({
      name: 'Copa Fin de Año CanchApp',
      discipline: 'Fútbol',
      eventDate: tomorrow,
      prize: '$4.000.000',
      slots: 16,
    });

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(PANEL_ADMIN_TEXTS.tournamentSuccess);
    expect(service.tournaments()).toHaveLength(1);
    expect(service.getCatalogSummary()).toContain('Copa Fin de Año CanchApp');
  });

  it('should register venue and court atomically from map modal payload', async () => {
    await service.loadCatalog();
    const res = await service.registerCourtFromMap({
      point: { lat: 6.438, lng: -75.331 },
      venueName: 'Arena El Hatillo #101',
      territoryType: 'vereda',
      department: 'Antioquia',
      city: 'Barbosa',
      neighborhood: 'Vereda El Hatillo',
      address: 'Km 4',
      latitude: 6.438,
      longitude: -75.331,
      disciplineId: 'd-futbol',
      courtName: 'Cancha Fútbol 7 El Hatillo 1',
      openTime: '07:00',
      closeTime: '22:00',
      hourlyRateCop: 85000,
      isMockData: true,
    });

    expect(res.ok).toBe(true);
    expect(apiMock.createVenueWithCourt).toHaveBeenCalled();
    expect(service.venues().some((v) => v.id === 'v-map-1')).toBe(true);
    expect(service.courts().some((c) => c.id === 'c-map-1')).toBe(true);
  });
});
