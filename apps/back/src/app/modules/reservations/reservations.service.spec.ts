import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Reservation } from './entities/reservation.entity';
import {
  getTodayIsoInTimezone,
  parseLocalDateTimeInTimezoneMs,
  ReservationsService,
} from './reservations.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<Reservation>) => data as Reservation),
    save: vi.fn(async (data: Reservation) => ({
      ...data,
      id: data.id || 'res-1',
    })),
    merge: vi.fn((t: Reservation, p: Partial<Reservation>) => ({ ...t, ...p })),
    delete: vi.fn(),
  };
}

describe('ReservationsService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: ReservationsService;
  const futureDate = new Date(Date.now() + 7 * 86400_000)
    .toISOString()
    .slice(0, 10);

  beforeEach(() => {
    repo = makeRepoMock();
    service = new ReservationsService(repo as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('filters reservations and prevents collisions or past dates', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll({ userId: 'u1', status: 'Confirmada' });
    expect(repo.find).toHaveBeenCalled();

    await expect(
      service.create({
        user_id: 'u1',
        court_id: 'c1',
        booking_date: '2020-01-01',
        start_time: '10:00',
        end_time: '11:00',
        total_cop: 90000,
      }),
    ).rejects.toThrow(BadRequestException);

    repo.findOne.mockResolvedValueOnce({ id: 'active-slot' });
    await expect(
      service.create({
        user_id: 'u1',
        court_id: 'c1',
        booking_date: futureDate,
        start_time: '10:00',
        end_time: '11:00',
        total_cop: 90000,
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOne.mockResolvedValueOnce(null);
    const created = await service.create({
      user_id: 'u1',
      court_id: 'c1',
      booking_date: futureDate,
      start_time: '10:00',
      end_time: '11:00',
      total_cop: 90000,
    });
    expect(created.code).toMatch(/^RES-/);
  });

  it('enforces >= 120 minute cancellation window (CA-11.3)', async () => {
    const tooClose = new Date(Date.now() + 30 * 60_000);
    const localDate = getTodayIsoInTimezone(tooClose, 'America/Bogota');
    const timeParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(tooClose);
    const localTime = `${timeParts.find((p) => p.type === 'hour')?.value}:${timeParts.find((p) => p.type === 'minute')?.value}`;
    repo.findOneBy.mockResolvedValueOnce({
      id: 'res-soon',
      booking_date: localDate,
      start_time: localTime,
      status: 'Confirmada',
    } as Reservation);
    await expect(service.cancel('res-soon')).rejects.toThrow(
      BadRequestException,
    );

    repo.findOneBy.mockResolvedValueOnce({
      id: 'res-far',
      booking_date: futureDate,
      start_time: '18:00',
      status: 'Confirmada',
    } as Reservation);
    const cancelled = await service.cancel('res-far');
    expect(cancelled.status).toBe('Cancelada');
    expect(cancelled.cancelled_at).toBeInstanceOf(Date);
  });

  it('uses America/Bogota date instead of UTC midnight when validating booking_date', async () => {
    // 2026-12-10T01:00:00Z is 2026-12-09 20:00 in America/Bogota (UTC-5)
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T01:00:00.000Z'));

    expect(
      getTodayIsoInTimezone(new Date(), 'America/Bogota'),
    ).toBe('2026-12-09');
    expect(
      parseLocalDateTimeInTimezoneMs('2026-12-09', '20:00', 'America/Bogota'),
    ).toBe(Date.parse('2026-12-10T01:00:00.000Z'));

    repo.findOne.mockResolvedValueOnce(null);
    const created = await service.create({
      user_id: 'u1',
      court_id: 'c1',
      booking_date: '2026-12-09',
      start_time: '21:00',
      end_time: '22:00',
      total_cop: 90000,
    });
    expect(created.booking_date).toBe('2026-12-09');

    await expect(
      service.create({
        user_id: 'u1',
        court_id: 'c1',
        booking_date: '2026-12-08',
        start_time: '21:00',
        end_time: '22:00',
        total_cop: 90000,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('updates and deletes reservation', async () => {
    repo.findOneBy.mockResolvedValueOnce({
      id: 'res-1',
      start_time: '10:00',
      end_time: '11:00',
    } as Reservation);
    await expect(
      service.update('res-1', { total_cop: 100000 }),
    ).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('res-1')).resolves.toBeUndefined();
  });
});
