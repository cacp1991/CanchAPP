import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import type { ExplorerClubItem } from './interfaz/components-explorer.interfaz';
import { ComponentsExplorerService } from './services/components-explorer.service';

describe('ComponentsExplorerService (HU-07, API connected)', () => {
  let apiMock: {
    getDisciplines: ReturnType<typeof vi.fn>;
    getVenues: ReturnType<typeof vi.fn>;
    getCourts: ReturnType<typeof vi.fn>;
    getNotifications: ReturnType<typeof vi.fn>;
  };
  let service: ComponentsExplorerService;

  beforeEach(() => {
    apiMock = {
      getDisciplines: vi.fn(() =>
        of([
          {
            id: 'd-padel',
            slug: 'padel',
            name: 'Pádel',
            icon: '🏓',
            image_url: 'assets/images/tournament-padel.png',
            display_order: 1,
            is_active: true,
          },
          {
            id: 'd-futbol',
            slug: 'futbol',
            name: 'Fútbol',
            icon: '⚽',
            image_url: 'assets/images/tournament-futbol.png',
            display_order: 2,
            is_active: true,
          },
        ]),
      ),
      getVenues: vi.fn(() =>
        of([
          {
            id: 'v-1',
            admin_user_id: 'a-1',
            name: 'Pádel Club Zona T',
            neighborhood: 'Zona T',
            city: 'Bogotá',
            address: 'Calle 82',
            latitude: 4.66,
            longitude: -74.05,
            distance_km: 1.2,
            created_at: '',
          },
          {
            id: 'v-2',
            admin_user_id: 'a-1',
            name: 'Golazo F5 Chicó',
            neighborhood: 'Chicó Norte',
            city: 'Bogotá',
            address: 'Calle 94',
            latitude: 4.68,
            longitude: -74.04,
            distance_km: 2.4,
            created_at: '',
          },
        ]),
      ),
      getCourts: vi.fn(() =>
        of([
          {
            id: 'c-1',
            venue_id: 'v-1',
            discipline_id: 'd-padel',
            name: 'Cancha 2 Cubierta',
            open_time: '07:00',
            close_time: '22:00',
            hourly_rate_cop: 90000,
            is_active: true,
            created_at: '',
          },
          {
            id: 'c-2',
            venue_id: 'v-2',
            discipline_id: 'd-futbol',
            name: 'Cancha Sintética Norte',
            open_time: '07:00',
            close_time: '22:00',
            hourly_rate_cop: 120000,
            is_active: true,
            created_at: '',
          },
        ]),
      ),
      getNotifications: vi.fn(() => of([])),
    };

    const injector = Injector.create({
      providers: [{ provide: CanchappApiService, useValue: apiMock }],
    });
    service = runInInjectionContext(
      injector,
      () => new ComponentsExplorerService(),
    );
  });

  it('debe cargar disciplinas y clubes reales desde el backend sin mocks', async () => {
    const { clubs, disciplines } = await service.loadExplorerData('gps');
    expect(disciplines).toHaveLength(2);
    expect(clubs).toHaveLength(2);
    expect(clubs[0].name).toBe('Pádel Club Zona T');
    expect(clubs[0].distanceKm).toBe(1.2);
  });

  it('debe ordenar clubes por distancia y filtrar por texto o disciplina', () => {
    const sampleClubs: ExplorerClubItem[] = [
      {
        id: 'c-2',
        courtId: 'c-2',
        disciplineId: 'futbol',
        disciplineLabel: 'Fútbol',
        distanceKm: 2.4,
        altDistanceKm: 0.9,
        name: 'Golazo F5 Chicó',
        courtLabel: 'Cancha Sintética',
        neighborhood: 'Chicó Norte',
        city: 'Bogotá',
        priceCop: 120000,
      },
      {
        id: 'c-1',
        courtId: 'c-1',
        disciplineId: 'padel',
        disciplineLabel: 'Pádel',
        distanceKm: 1.2,
        altDistanceKm: 3.1,
        name: 'Pádel Club Zona T',
        courtLabel: 'Cancha 2',
        neighborhood: 'Zona T',
        city: 'Bogotá',
        priceCop: 90000,
      },
    ];

    const gpsSorted = service.filterAndSortClubs(sampleClubs, '', null, 'gps');
    expect(gpsSorted[0].name).toBe('Pádel Club Zona T');

    const byQuery = service.filterAndSortClubs(
      sampleClubs,
      'Chicó',
      null,
      'gps',
    );
    expect(byQuery).toHaveLength(1);

    const byDiscipline = service.filterAndSortClubs(
      sampleClubs,
      '',
      'padel',
      'gps',
    );
    expect(byDiscipline).toHaveLength(1);
  });

  it('debe formatear distancia, meta y tarifa COP por hora', () => {
    expect(service.formatDistance(1.2)).toBe('1.2 km');
    expect(service.formatPricePerHour(90000)).toContain('90.000/h');
  });
});
