import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserLocation } from './entities/user-location.entity';
import { UserLocationsService } from './user-locations.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<UserLocation>) => data as UserLocation),
    save: vi.fn(async (data: UserLocation) => ({
      ...data,
      id: data.id || 'loc-1',
    })),
    merge: vi.fn((t: UserLocation, p: Partial<UserLocation>) => ({
      ...t,
      ...p,
    })),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

describe('UserLocationsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: UserLocationsService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new UserLocationsService(repo as never);
  });

  it('lists locations ordered by default and created_at', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll('u-1');
    expect(repo.find).toHaveBeenCalledWith({
      where: { user_id: 'u-1' },
      order: { is_default: 'DESC', created_at: 'DESC' },
    });

    await service.findAll();
    expect(repo.find).toHaveBeenCalledWith({
      where: {},
      order: { is_default: 'DESC', created_at: 'DESC' },
    });
  });

  it('validates fields and coordinates on create and clears previous defaults', async () => {
    await expect(
      service.create({
        user_id: 'u-1',
        label: ' ',
        city: 'Bogotá',
        latitude: 4.6,
        longitude: -74.0,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        user_id: 'u-1',
        label: 'Casa',
        city: '',
        latitude: 4.6,
        longitude: -74.0,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        user_id: 'u-1',
        label: 'Casa',
        city: 'Bogotá',
        latitude: 100,
        longitude: -74.0,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        user_id: 'u-1',
        label: 'Casa',
        city: 'Bogotá',
        latitude: 4.6,
        longitude: -220,
      }),
    ).rejects.toThrow(BadRequestException);

    const created = await service.create({
      user_id: 'u-1',
      label: 'Vereda El Hatillo',
      territory_type: 'vereda',
      city: 'Barbosa',
      neighborhood: 'El Hatillo',
      latitude: 6.438,
      longitude: -75.331,
      is_default: true,
    });
    expect(repo.update).toHaveBeenCalledWith(
      { user_id: 'u-1' },
      { is_default: false },
    );
    expect(created.is_default).toBe(true);
    expect(created.territory_type).toBe('vereda');
  });

  it('updates, sets default, and deletes locations', async () => {
    const existing = {
      id: 'loc-1',
      user_id: 'u-1',
      label: 'Casa',
      city: 'Bogotá',
      territory_type: 'ciudad',
      neighborhood: 'Chapinero',
      latitude: 4.64,
      longitude: -74.06,
      is_default: false,
    } as UserLocation;

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.findOneBy.mockResolvedValue(existing);
    const updated = await service.update('loc-1', {
      label: '  Oficina ',
      is_default: true,
    });
    expect(updated.label).toBe('Oficina');

    const defaulted = await service.setDefault('loc-1');
    expect(defaulted.is_default).toBe(true);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('loc-1')).resolves.toBeUndefined();
  });
});
