import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Notification } from './entities/notification.entity';
import { NotificationsService } from './notifications.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Notification>) => data as Notification),
    save: vi.fn(async (data: Notification) => ({
      ...data,
      id: data.id || 'not-1',
    })),
    merge: vi.fn((t: Notification, p: Partial<Notification>) => ({
      ...t,
      ...p,
    })),
    delete: vi.fn(),
  };
}

describe('NotificationsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: NotificationsService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new NotificationsService(repo as never);
  });

  it('lists notifications ordered newest first and creates alert', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll('u1', true);
    expect(repo.find).toHaveBeenCalled();

    expect(() =>
      service.create({
        user_id: 'u1',
        category: 'pago_pendiente',
        title: '',
        detail: '',
      }),
    ).toThrow(BadRequestException);

    const created = await service.create({
      user_id: 'u1',
      category: 'pago_pendiente',
      severity: 'warning',
      title: 'Pago pendiente',
      detail: 'Vence hoy a las 18:00',
    });
    expect(created.is_read).toBe(false);
  });

  it('marks notification as read, updates, and deletes', async () => {
    repo.findOneBy.mockResolvedValue({
      id: 'not-1',
      is_read: false,
    } as Notification);
    const read = await service.markAsRead('not-1');
    expect(read.is_read).toBe(true);

    await expect(
      service.update('not-1', { title: 'Actualizado' }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('not-1')).resolves.toBeUndefined();
  });
});
