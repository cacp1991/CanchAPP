import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Venue } from './entities/venue.entity';
import { VenuesService } from './venues.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Venue>) => data as Venue),
    save: vi.fn(async (data: Venue) => ({ ...data, id: data.id || 'ven-1' })),
    merge: vi.fn((t: Venue, p: Partial<Venue>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('VenuesService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: VenuesService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new VenuesService(repo as never);
  });

  it('filters by query/city and sorts by Haversine GPS distance', async () => {
    repo.find.mockResolvedValue([
      {
        id: 'v1',
        name: 'Club Norte',
        neighborhood: 'Usaquén',
        city: 'Bogotá',
        latitude: 4.71,
        longitude: -74.03,
      },
      {
        id: 'v2',
        name: 'Club Chapinero',
        neighborhood: 'Chapinero',
        city: 'Bogotá',
        latitude: 4.64,
        longitude: -74.06,
      },
      {
        id: 'v3',
        name: 'Sede Medellín',
        neighborhood: 'Poblado',
        city: 'Medellín',
        latitude: 6.21,
        longitude: -75.57,
      },
    ]);

    const res = await service.findAll({
      city: 'Bogotá',
      q: 'Club',
      lat: 4.64,
      lng: -74.06,
    });
    expect(res).toHaveLength(2);
    expect(res[0].id).toBe('v2');
    expect(res[0].distance_km).toBe(0);
  });

  it('validates coordinates, name and duplicate venue on create', async () => {
    await expect(
      service.create({
        admin_user_id: 'u1',
        name: '',
        neighborhood: 'n',
        city: 'c',
        address: 'a',
        latitude: 4.6,
        longitude: -74.0,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        admin_user_id: 'u1',
        name: 'Club',
        neighborhood: 'n',
        city: 'c',
        address: 'a',
        latitude: 120,
        longitude: -74.0,
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup' });
    await expect(
      service.create({
        admin_user_id: 'u1',
        name: 'Club',
        neighborhood: 'n',
        city: 'c',
        address: 'a',
        latitude: 4.6,
        longitude: -74.0,
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({
        admin_user_id: 'u1',
        name: 'Club Nuevo',
        neighborhood: 'n',
        city: 'c',
        address: 'a',
        latitude: 4.6,
        longitude: -74.0,
      }),
    ).resolves.toBeDefined();
  });

  it('updates and removes venue', async () => {
    const venue = {
      id: 'ven-1',
      name: 'Club Norte',
      latitude: 4.7,
      longitude: -74.0,
    } as Venue;
    repo.findOneBy.mockResolvedValueOnce(venue).mockResolvedValueOnce(null);
    await expect(
      service.update('ven-1', { name: 'Club Renovado', latitude: 4.71 }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('ven-1')).resolves.toBeUndefined();
  });

  it('filters by radiusKm and viewport bounds', async () => {
    repo.find.mockResolvedValue([
      {
        id: 'v1',
        name: 'Cerca',
        neighborhood: 'Chapinero',
        city: 'Bogotá',
        latitude: 4.64,
        longitude: -74.06,
      },
      {
        id: 'v2',
        name: 'Lejos',
        neighborhood: 'El Poblado',
        city: 'Medellín',
        latitude: 6.21,
        longitude: -75.57,
      },
    ]);

    const byRadius = await service.findAll({
      lat: 4.64,
      lng: -74.06,
      radiusKm: 20,
    });
    expect(byRadius).toHaveLength(1);
    expect(byRadius[0].id).toBe('v1');

    const byBounds = await service.findAll({
      bounds: { swLat: 6.0, neLat: 6.5, swLng: -76.0, neLng: -75.0 },
    });
    expect(byBounds).toHaveLength(1);
    expect(byBounds[0].id).toBe('v2');
  });

  it('builds map summaries and creates venue with court', async () => {
    const courtRepo = {
      find: vi.fn().mockResolvedValue([
        {
          id: 'c1',
          venue_id: 'v1',
          name: 'Cancha Central',
          discipline_id: 'd1',
          hourly_rate_cop: 85000,
          open_time: '07:00',
          close_time: '22:00',
          is_active: true,
        },
      ]),
      findOneBy: vi.fn().mockResolvedValue(null),
      create: vi.fn((d: Record<string, unknown>) => d),
      save: vi.fn(async (d: Record<string, unknown>) => ({
        ...d,
        id: 'c-new',
      })),
    };

    const mapService = new VenuesService(repo as never, courtRepo as never);
    repo.find.mockResolvedValue([
      {
        id: 'v1',
        name: 'Sede Rural',
        neighborhood: 'Vereda El Hatillo',
        city: 'Barbosa',
        latitude: 6.43,
        longitude: -75.33,
      },
    ]);

    const summaries = await mapService.findForMap({ lat: 6.43, lng: -75.33 });
    expect(summaries).toHaveLength(1);
    expect(summaries[0].courts_count).toBe(1);
    expect(summaries[0].min_hourly_rate_cop).toBe(85000);

    repo.findOneBy.mockResolvedValueOnce(null);
    const created = await mapService.createWithCourt({
      admin_user_id: 'u1',
      venue_name: 'Complejo Barbosa #101',
      neighborhood: 'Vereda El Hatillo',
      city: 'Barbosa',
      department: 'Antioquia',
      territory_type: 'vereda',
      address: 'Km 3 Vía Hatillo',
      latitude: 6.438,
      longitude: -75.331,
      is_mock_data: true,
      discipline_id: 'd1',
      court_name: 'Cancha Sintética 1',
      open_time: '07:00',
      close_time: '22:00',
      hourly_rate_cop: 90000,
    });

    expect(created.venue.id).toBe('ven-1');
    expect(created.court.id).toBe('c-new');
  });

  it('returns mapbox public config from environment', () => {
    const prev = process.env.MAPBOX_ACCESS_TOKEN;
    process.env.MAPBOX_ACCESS_TOKEN = 'pk.test-token';
    expect(service.getMapConfig()).toEqual({
      mapbox_access_token: 'pk.test-token',
      configured: true,
    });
    process.env.MAPBOX_ACCESS_TOKEN = '';
    expect(service.getMapConfig()).toEqual({
      mapbox_access_token: '',
      configured: false,
    });
    if (prev !== undefined) {
      process.env.MAPBOX_ACCESS_TOKEN = prev;
    } else {
      delete process.env.MAPBOX_ACCESS_TOKEN;
    }
  });
});
