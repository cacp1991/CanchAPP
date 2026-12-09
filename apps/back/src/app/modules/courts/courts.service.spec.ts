import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CourtsService } from './courts.service';
import { Court } from './entities/court.entity';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Court>) => data as Court),
    save: vi.fn(async (data: Court) => ({ ...data, id: data.id || 'crt-1' })),
    merge: vi.fn((t: Court, p: Partial<Court>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('CourtsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: CourtsService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new CourtsService(repo as never);
  });

  it('filters courts by venue, discipline and active', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll({ venueId: 'v1', disciplineId: 'd1', active: true });
    expect(repo.find).toHaveBeenCalled();
  });

  it('enforces positive hourly_rate_cop, valid hours, and unique name per venue', async () => {
    await expect(
      service.create({
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Cancha 1',
        open_time: '08:00',
        close_time: '22:00',
        hourly_rate_cop: 0,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create({
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Cancha 1',
        open_time: '22:00',
        close_time: '08:00',
        hourly_rate_cop: 90000,
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup' });
    await expect(
      service.create({
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Cancha 1',
        open_time: '08:00',
        close_time: '22:00',
        hourly_rate_cop: 90000,
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Cancha 1',
        open_time: '08:00',
        close_time: '22:00',
        hourly_rate_cop: 90000,
      }),
    ).resolves.toBeDefined();
  });

  it('updates and deletes court', async () => {
    const existing = {
      id: 'crt-1',
      venue_id: 'v1',
      name: 'Cancha 1',
      open_time: '08:00',
      close_time: '22:00',
      hourly_rate_cop: 90000,
    } as Court;
    repo.findOneBy.mockResolvedValueOnce(existing).mockResolvedValueOnce(null);
    await expect(
      service.update('crt-1', {
        name: 'Cancha Central',
        hourly_rate_cop: 110000,
      }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('crt-1')).resolves.toBeUndefined();
  });
});
