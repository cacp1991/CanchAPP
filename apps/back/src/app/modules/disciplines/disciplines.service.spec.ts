import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DisciplinesService } from './disciplines.service';
import { Discipline } from './entities/discipline.entity';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Discipline>) => data as Discipline),
    save: vi.fn(async (data: Discipline) => ({
      ...data,
      id: data.id || 'disc-1',
    })),
    merge: vi.fn((t: Discipline, p: Partial<Discipline>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('DisciplinesService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: DisciplinesService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new DisciplinesService(repo as never);
  });

  it('finds all disciplines with optional active filter', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll();
    await service.findAll(true);
    expect(repo.find).toHaveBeenCalledTimes(2);
  });

  it('validates create fields and uniqueness', async () => {
    await expect(
      service.create({ slug: '', name: '', icon: 'i', image_url: 'u' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup-slug' });
    await expect(
      service.create({
        slug: 'tenis',
        name: 'Tenis',
        icon: 'i',
        image_url: 'u',
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'dup-name' });
    await expect(
      service.create({
        slug: 'tenis',
        name: 'Tenis',
        icon: 'i',
        image_url: 'u',
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValue(null);
    const created = await service.create({
      slug: 'TENIS',
      name: 'Tenis',
      icon: 'pi-star',
      image_url: '/img.jpg',
    });
    expect(created.slug).toBe('tenis');
  });

  it('updates and removes discipline', async () => {
    const existing: Discipline = {
      id: 'disc-1',
      slug: 'tenis',
      name: 'Tenis',
      icon: 'pi-star',
      image_url: '/img.jpg',
      display_order: 1,
      is_active: true,
    };
    repo.findOneBy
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    const updated = await service.update('disc-1', {
      slug: 'padel',
      name: 'Pádel',
    });
    expect(updated.slug).toBe('padel');

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('disc-1')).resolves.toBeUndefined();
  });
});
