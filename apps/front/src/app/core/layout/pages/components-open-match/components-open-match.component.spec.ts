import '@angular/compiler';
import { HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import { SessionService } from '../../../../core/auth/session.service';
import type { OpenMatchItem } from './interfaz/components-open-match.interfaz';
import { ComponentsOpenMatchService } from './services/components-open-match.service';

describe('ComponentsOpenMatchService (HU-13, API connected)', () => {
  let apiMock: {
    getOpenMatches: ReturnType<typeof vi.fn>;
    getCourts: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getDisciplines: ReturnType<typeof vi.fn>;
    getOpenMatchParticipants: ReturnType<typeof vi.fn>;
    joinOpenMatch: ReturnType<typeof vi.fn>;
    bootstrapMapPoint: ReturnType<typeof vi.fn>;
    bootstrapDemoData: ReturnType<typeof vi.fn>;
  };
  let sessionService: SessionService;
  let service: ComponentsOpenMatchService;

  beforeEach(() => {
    apiMock = {
      getOpenMatches: vi.fn(() =>
        of([
          {
            id: 'm1-uuid',
            creator_user_id: 'u1',
            court_id: 'c1',
            discipline_id: 'd1',
            starts_at: '2026-12-10T19:00:00Z',
            skill_level: 'Intermedio',
            max_players: 4,
            slots_remaining: 2,
            status: 'Abierto',
            image_url: null,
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
            name: 'Cancha 2',
            open_time: '08:00',
            close_time: '22:00',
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
      getOpenMatchParticipants: vi.fn(() => of([])),
      joinOpenMatch: vi.fn(() =>
        of({ match_id: 'm1-uuid', user_id: 'user-uuid-1', joined_at: '' }),
      ),
      bootstrapMapPoint: vi.fn(() =>
        of({
          venue: {
            id: 'v-new',
            name: 'Arena El Hatillo Fútbol #ABC',
            city: 'Barbosa',
            neighborhood: 'Vereda El Hatillo',
            latitude: 6.438,
            longitude: -75.331,
          },
          court: { id: 'c-new', name: 'Cancha Fútbol 1' },
          discipline: {
            id: 'd-fut',
            slug: 'futbol',
            name: 'Fútbol',
            icon: '⚽',
            image_url: 'assets/images/tournament-futbol.png',
          },
          openMatch: {
            id: 'm-new',
            starts_at: '2026-12-15T19:00:00Z',
            skill_level: 'Intermedio',
            max_players: 10,
            slots_remaining: 5,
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
      () => new ComponentsOpenMatchService(),
    );
  });

  it('debe cargar partidos reales desde PostgreSQL sin mocks', async () => {
    const matches = await service.loadMatches();
    expect(matches).toHaveLength(1);
    expect(matches[0].disciplineLabel).toBe('Pádel');
    expect(matches[0].venue).toBe('Pádel Club Zona T');
  });

  it('debe permitir unirse vía API, decrementar cupos y evitar doble unión (CA-13.3, CA-13.4)', async () => {
    const initial: OpenMatchItem[] = [
      {
        id: 'm1-uuid',
        discipline: 'padel',
        sportIcon: '🏓',
        disciplineLabel: 'Pádel',
        scheduleLabel: 'Hoy 19:00',
        levelLabel: 'Intermedio',
        venue: 'Pádel Club Zona T',
        slotsRemaining: 1,
        maxPlayers: 4,
        joined: false,
        imageUrl: '',
      },
    ];

    const joined = await service.joinMatch(initial, 'm1-uuid');
    expect(joined.updatedList[0].joined).toBe(true);
    expect(joined.updatedList[0].slotsRemaining).toBe(0);
    expect(joined.banner.title).toBe('¡Te uniste al partido!');

    const duplicate = await service.joinMatch(joined.updatedList, 'm1-uuid');
    expect(duplicate.banner.title).toBe('Ya te uniste a este partido');

    apiMock.joinOpenMatch.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    const conflict = await service.joinMatch(initial, 'm1-uuid');
    expect(conflict.banner.title).toBe('Ya te uniste a este partido');
  });

  it('debe formatear y filtrar partidos correctamente', () => {
    const fullMatch: OpenMatchItem = {
      id: 'm2',
      discipline: 'voleibol',
      sportIcon: '🏐',
      disciplineLabel: 'Voleibol',
      scheduleLabel: 'Mañana 18:00',
      levelLabel: 'Intermedio',
      venue: 'Coliseo Salitre',
      slotsRemaining: 0,
      maxPlayers: 12,
      joined: false,
      imageUrl: '',
    };

    expect(service.canJoin(fullMatch)).toBe(false);
    expect(service.getButtonLabel(fullMatch)).toBe('Completo');
    expect(service.formatSubtitle(fullMatch)).toBe(
      'Coliseo Salitre · 0 cupos disponibles',
    );
    expect(service.filterMatches([fullMatch], 'voleibol')).toHaveLength(1);
  });

  it('debe crear y cargar un centro con partido abierto al hacer clic en un punto del mapa', async () => {
    const initial = await service.loadMatches();
    expect(initial[0].latitude).toBeDefined();
    expect(service.formatEyebrow(initial[0])).toContain('Intermedio');
    expect(service.formatTitle(initial[0])).toContain('Pádel');
    expect(service.computeCounts(initial).total).toBe(1);

    const res = await service.bootstrapPointIntoOpenMatches(
      { lat: 6.438, lng: -75.331 },
      initial,
    );
    expect(res.createdItem).not.toBeNull();
    expect(res.updatedList).toHaveLength(initial.length + 1);
    expect(res.createdItem?.venue).toContain('Arena El Hatillo');

    apiMock.bootstrapMapPoint.mockReturnValueOnce(
      throwError(() => new Error('network')),
    );
    const failedPoint = await service.bootstrapPointIntoOpenMatches(
      { lat: 6.438, lng: -75.331 },
      initial,
    );
    expect(failedPoint.createdItem).toBeNull();

    const more = await service.generateMoreMatches();
    expect(apiMock.bootstrapDemoData).toHaveBeenCalledWith({
      forceMore: true,
      centersCount: 3,
    });
    expect(more.banner.title).toContain('simulados');

    apiMock.getOpenMatches.mockReturnValueOnce(of([])).mockReturnValueOnce(
      of([
        {
          id: 'm-auto',
          creator_user_id: 'u1',
          court_id: 'c1',
          discipline_id: 'd1',
          starts_at: '2026-12-10T19:00:00Z',
          skill_level: 'Intermedio',
          max_players: 4,
          slots_remaining: 2,
          status: 'Abierto',
          image_url: null,
          created_at: '',
        },
      ]),
    );
    const autoSeeded = await service.loadMatches();
    expect(autoSeeded).toHaveLength(1);

    apiMock.bootstrapDemoData.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { message: 'Espera 30s' },
          }),
      ),
    );
    const rateLimited = await service.generateMoreMatches();
    expect(rateLimited.banner.title).toContain('Límite');
    expect(rateLimited.banner.detail).toContain('30s');
  });
});
