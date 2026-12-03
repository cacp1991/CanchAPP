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
});
