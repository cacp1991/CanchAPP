import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Tournament } from './entities/tournament.entity';
import { TournamentsService } from './tournaments.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Tournament>) => data as Tournament),
    save: vi.fn(async (data: Tournament) => ({
      ...data,
      id: data.id || 'trn-1',
    })),
    merge: vi.fn((t: Tournament, p: Partial<Tournament>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('TournamentsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: TournamentsService;
  const futureDate = new Date(Date.now() + 14 * 86400_000)
    .toISOString()
    .slice(0, 10);

  beforeEach(() => {
    repo = makeRepoMock();
    service = new TournamentsService(repo as never);
  });

  it('enforces max_slots between 2..64 and future event_date (CA-16.2)', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll({
      disciplineId: 'd1',
      venueId: 'v1',
      status: 'Abierto',
    });

    expect(() =>
      service.create({
        created_by_admin_id: 'a1',
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Copa',
        event_date: futureDate,
        prize_cop: 1_000_000,
        max_slots: 1,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      service.create({
        created_by_admin_id: 'a1',
        venue_id: 'v1',
        discipline_id: 'd1',
        name: 'Copa',
        event_date: '2020-01-01',
        prize_cop: 1_000_000,
        max_slots: 16,
      }),
    ).toThrow(BadRequestException);

    const created = await service.create({
      created_by_admin_id: 'a1',
      venue_id: 'v1',
      discipline_id: 'd1',
      name: 'Copa Primavera',
      event_date: futureDate,
      prize_cop: 1_500_000,
      max_slots: 16,
    });
    expect(created.slots_remaining).toBe(16);
    expect(created.status).toBe('Abierto');
  });

  it('updates and deletes tournament', async () => {
    repo.findOneBy.mockResolvedValue({
      id: 'trn-1',
      max_slots: 16,
      slots_remaining: 8,
    } as Tournament);
    await expect(
      service.update('trn-1', { prize_cop: 2_000_000 }),
    ).resolves.toBeDefined();

    await expect(service.update('trn-1', { max_slots: 100 })).rejects.toThrow(
      BadRequestException,
    );

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('trn-1')).resolves.toBeUndefined();
  });
});
