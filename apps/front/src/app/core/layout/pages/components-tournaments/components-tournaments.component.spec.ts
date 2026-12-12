import '@angular/compiler';
import { HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import type { TournamentItem } from './interfaz/components-tournaments.interfaz';
import { ComponentsTournamentsService } from './services/components-tournaments.service';

describe('ComponentsTournamentsService (HU-14, API connected)', () => {
  let apiMock: {
    getTournaments: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getDisciplines: ReturnType<typeof vi.fn>;
    getTournamentEnrollments: ReturnType<typeof vi.fn>;
    enrollInTournament: ReturnType<typeof vi.fn>;
    bootstrapMapPoint: ReturnType<typeof vi.fn>;
    bootstrapDemoData: ReturnType<typeof vi.fn>;
  };
  let sessionService: SessionService;
  let service: ComponentsTournamentsService;

  beforeEach(() => {
    apiMock = {
      getTournaments: vi.fn(() =>
        of([
          {
            id: 't1-uuid',
            created_by_admin_id: 'a1',
            venue_id: 'v1',
            discipline_id: 'd1',
            name: 'Copa Nocturna de Pádel',
            event_date: '2026-12-20',
            prize_cop: 3000000,
            max_slots: 16,
            slots_remaining: 6,
            status: 'Abierto',
            image_url: null,
            created_at: '',
          },
        ]),
      ),
      getVenues: vi.fn(() =>
        of([
          {
            id: 'v1',
            admin_user_id: 'a1',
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
      getDisciplines: vi.fn(() =>
        of([
          {
            id: 'd1',
            slug: 'padel',
            name: 'Pádel',
            icon: '🏓',
            image_url: 'assets/images/tournament-padel.png',
            display_order: 1,
            is_active: true,
          },
        ]),
      ),
      getTournamentEnrollments: vi.fn(() => of([])),
      enrollInTournament: vi.fn(() =>
        of({
          tournament_id: 't1-uuid',
          user_id: 'user-uuid-1',
          team_name: null,
          enrolled_at: '',
        }),
      ),
      bootstrapMapPoint: vi.fn(() =>
        of({
          venue: {
            id: 'v-map',
            name: 'Club Rionegro #Z1',
            city: 'Rionegro',
            neighborhood: 'San Antonio',
            latitude: 6.155,
            longitude: -75.374,
          },
          discipline: {
            id: 'd-tenis',
            slug: 'tenis',
            name: 'Tenis',
            icon: '🎾',
            image_url: 'assets/images/tournament-tenis.png',
          },
          tournament: {
            id: 't-new',
            name: 'Copa Rionegro Tenis Z1',
            event_date: '2026-12-28',
            prize_cop: 2500000,
            max_slots: 16,
            slots_remaining: 8,
            image_url: null,
          },
        }),
      ),
      bootstrapDemoData: vi.fn(() => of({ seeded: true })),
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
      () => new ComponentsTournamentsService(),
    );
  });

  it('debe cargar torneos reales desde PostgreSQL sin mocks', async () => {
    const list = await service.loadTournaments();
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('Copa Nocturna de Pádel');
    expect(list[0].enrolled).toBe(false);
  });

  it('debe formatear premios y badges de cupos correctamente (CA-14.2)', () => {
    expect(service.formatPrize(3000000)).toContain('3.000.000');
    expect(service.formatSlotsBadge(6)).toBe('6 cupos');
    expect(service.formatSlotsBadge(1)).toBe('1 cupo');
    expect(service.formatSlotsBadge(0)).toBe('Sin cupos');
  });

  it('debe inscribir vía POST /api/tournament-enrollments y evitar duplicados (CA-14.1, CA-14.3)', async () => {
    const list: TournamentItem[] = [
      {
        id: 't1-uuid',
        title: 'Copa Nocturna de Pádel',
        discipline: 'padel',
        sportIcon: '🏓',
        prizeAmount: 3000000,
        dateLabel: '20 dic',
        venue: 'Pádel Club Zona T',
        slotsRemaining: 6,
        maxSlots: 16,
        enrolled: false,
        imageUrl: '',
      },
    ];

    const result = await service.enroll(list, 't1-uuid');
    expect(result.updatedList[0].enrolled).toBe(true);
    expect(result.updatedList[0].slotsRemaining).toBe(5);
    expect(result.banner.title).toBe('Inscripción confirmada');

    const dup = await service.enroll(result.updatedList, 't1-uuid');
    expect(dup.banner.title).toBe('Ya estás inscrito');

    apiMock.enrollInTournament.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    const conflict = await service.enroll(list, 't1-uuid');
    expect(conflict.banner.title).toBe('Ya estás inscrito');
  });

  it('debe cerrar la inscripción cuando el torneo tiene 0 cupos (CA-14.4)', async () => {
    const closedList: TournamentItem[] = [
      {
        id: 't2',
        title: 'Open',
        discipline: 'tenis',
        sportIcon: '🎾',
        prizeAmount: 5000000,
        dateLabel: '22 dic',
        venue: 'Arena Usaquén',
        slotsRemaining: 0,
        maxSlots: 24,
        enrolled: false,
        imageUrl: '',
      },
    ];
    expect(service.canEnroll(closedList[0])).toBe(false);
    expect(service.getButtonLabel(closedList[0])).toBe('Cupos agotados');

    const result = await service.enroll(closedList, 't2');
    expect(result.updatedList[0].enrolled).toBe(false);
    expect(result.banner.title).toBe('Inscripciones cerradas');
  });

  it('debe generar torneo al seleccionar un punto del mapa', async () => {
    const initial = await service.loadTournaments();
    expect(initial[0].latitude).toBeDefined();
    expect(service.formatMeta(initial[0])).toContain('Pádel Club Zona T');
    expect(service.computeCounts(initial).total).toBe(1);

    const res = await service.bootstrapPointIntoTournaments(
      { lat: 6.155, lng: -75.374 },
      initial,
    );
    expect(res.createdItem).not.toBeNull();
    expect(res.updatedList).toHaveLength(initial.length + 1);
    expect(res.createdItem?.venue).toContain('Club Rionegro');

    apiMock.bootstrapMapPoint.mockReturnValueOnce(
      throwError(() => new Error('network')),
    );
    const failed = await service.bootstrapPointIntoTournaments(
      { lat: 6.155, lng: -75.374 },
      initial,
    );
    expect(failed.createdItem).toBeNull();

    const more = await service.generateMoreTournaments();
    expect(apiMock.bootstrapDemoData).toHaveBeenCalledWith({
      forceMore: true,
      centersCount: 3,
    });
    expect(more.banner.title).toContain('simulados');

    apiMock.getTournaments.mockReturnValueOnce(of([])).mockReturnValueOnce(
      of([
        {
          id: 't-auto',
          created_by_admin_id: 'a1',
          venue_id: 'v1',
          discipline_id: 'd1',
          name: 'Copa Auto',
          event_date: '2026-12-20',
          prize_cop: 1500000,
          max_slots: 16,
          slots_remaining: 6,
          status: 'Abierto',
          image_url: null,
          created_at: '',
        },
      ]),
    );
    const autoSeeded = await service.loadTournaments();
    expect(autoSeeded).toHaveLength(1);

    apiMock.bootstrapDemoData.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { message: 'Espera 45s' },
          }),
      ),
    );
    const rateLimited = await service.generateMoreTournaments();
    expect(rateLimited.banner.title).toContain('Límite');
    expect(rateLimited.banner.detail).toContain('45s');
  });
});
