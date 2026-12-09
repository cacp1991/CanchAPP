import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenMatch } from './entities/open-match.entity';
import { OpenMatchesService } from './open-matches.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<OpenMatch>) => data as OpenMatch),
    save: vi.fn(async (data: OpenMatch) => ({
      ...data,
      id: data.id || 'om-1',
    })),
    merge: vi.fn((t: OpenMatch, p: Partial<OpenMatch>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('OpenMatchesService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: OpenMatchesService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new OpenMatchesService(repo as never);
  });

  it('lists and validates open match player limits (CA-13.4)', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll({
      disciplineId: 'd1',
      skillLevel: 'Intermedio',
      status: 'Abierto',
    });
    expect(repo.find).toHaveBeenCalled();

    expect(() =>
      service.create({
        creator_user_id: 'u1',
        court_id: 'c1',
        discipline_id: 'd1',
        starts_at: new Date().toISOString(),
        skill_level: 'Intermedio',
        max_players: 1,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      service.create({
        creator_user_id: 'u1',
        court_id: 'c1',
        discipline_id: 'd1',
        starts_at: new Date().toISOString(),
        skill_level: 'Intermedio',
        max_players: 4,
        slots_remaining: 5,
      }),
    ).toThrow(BadRequestException);

    const created = await service.create({
      creator_user_id: 'u1',
      court_id: 'c1',
      discipline_id: 'd1',
      starts_at: new Date().toISOString(),
      skill_level: 'Intermedio',
      max_players: 4,
    });
    expect(created.slots_remaining).toBe(3);
    expect(created.status).toBe('Abierto');
  });

  it('updates and deletes open match', async () => {
    repo.findOneBy.mockResolvedValue({
      id: 'om-1',
      max_players: 4,
      slots_remaining: 2,
      starts_at: new Date(),
    } as OpenMatch);
    await expect(
      service.update('om-1', { skill_level: 'Avanzado' }),
    ).resolves.toBeDefined();

    await expect(
      service.update('om-1', { slots_remaining: -1 }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('om-1')).resolves.toBeUndefined();
  });
});
