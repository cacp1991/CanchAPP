import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACKGROUND_TOURNAMENT_INTERVALS_MINUTES,
  DemoSeedService,
  PROJECT_DISCIPLINES,
} from './demo-seed.service';

function makeRepoMock(initialCount = 0) {
  let seq = 1;
  return {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue(null),
    findOneBy: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(initialCount),
    create: vi.fn((data: Record<string, unknown>) => data),
    save: vi.fn(async (data: Record<string, unknown>) => ({
      ...data,
      id: data['id'] || `id-${seq++}`,
    })),
  };
}

describe('DemoSeedService (Faker catalog & map-point bootstrap)', () => {
  let userRepo: ReturnType<typeof makeRepoMock>;
  let disciplineRepo: ReturnType<typeof makeRepoMock>;
  let venueRepo: ReturnType<typeof makeRepoMock>;
  let courtRepo: ReturnType<typeof makeRepoMock>;
  let openMatchRepo: ReturnType<typeof makeRepoMock>;
  let tournamentRepo: ReturnType<typeof makeRepoMock>;
  let reservationRepo: ReturnType<typeof makeRepoMock>;
  let paymentRepo: ReturnType<typeof makeRepoMock>;
  let service: DemoSeedService;

  beforeEach(() => {
    userRepo = makeRepoMock();
    disciplineRepo = makeRepoMock();
    venueRepo = makeRepoMock();
    courtRepo = makeRepoMock();
    openMatchRepo = makeRepoMock();
    tournamentRepo = makeRepoMock();
    reservationRepo = makeRepoMock();
    paymentRepo = makeRepoMock();

    service = new DemoSeedService(
      userRepo as never,
      disciplineRepo as never,
      venueRepo as never,
      courtRepo as never,
      openMatchRepo as never,
      tournamentRepo as never,
      reservationRepo as never,
      paymentRepo as never,
    );
  });

  it('seeds all 10 project disciplines and randomized centers, matches, tournaments, and reservations', async () => {
    const summary = await service.seedDemoCatalog({ forceMore: false });

    expect(summary.seeded).toBe(true);
    expect(summary.disciplines).toBe(PROJECT_DISCIPLINES.length);
    expect(summary.venues).toBe(PROJECT_DISCIPLINES.length);
    expect(summary.courts).toBe(PROJECT_DISCIPLINES.length);
    expect(summary.openMatches).toBe(PROJECT_DISCIPLINES.length);
    expect(summary.tournaments).toBe(PROJECT_DISCIPLINES.length);
    expect(summary.reservations).toBe(PROJECT_DISCIPLINES.length);
    expect(paymentRepo.save).toHaveBeenCalledTimes(PROJECT_DISCIPLINES.length);
  });

  it('skips initial seed when catalog already exists unless forceMore is true', async () => {
    venueRepo.count.mockResolvedValue(4);
    openMatchRepo.count.mockResolvedValue(4);
    tournamentRepo.count.mockResolvedValue(4);
    courtRepo.count.mockResolvedValue(4);
    reservationRepo.count.mockResolvedValue(4);

    const skipped = await service.seedDemoCatalog({ forceMore: false });
    expect(skipped.seeded).toBe(false);
    expect(skipped.venues).toBe(4);

    const forced = await service.seedDemoCatalog({
      forceMore: true,
      centersCount: 3,
    });
    expect(forced.seeded).toBe(true);
    expect(forced.venues).toBe(3);
  });

  it('bootstraps a full center + open match + tournament + reservation at a map point and validates coordinates', async () => {
    await expect(
      service.bootstrapPoint({ lat: 120, lng: -74 }),
    ).rejects.toThrow(BadRequestException);

    const result = await service.bootstrapPoint({
      lat: 6.438,
      lng: -75.331,
      discipline_slug: 'futbol',
    });

    expect(result.venue.latitude).toBe(6.438);
    expect(result.venue.longitude).toBe(-75.331);
    expect(result.venue.city).toBe('Barbosa');
    expect(result.discipline.slug).toBe('futbol');
    expect(result.openMatch.court_id).toBe(result.court.id);
    expect(result.tournament.venue_id).toBe(result.venue.id);
    expect(result.reservation.court_id).toBe(result.court.id);
  });

  it('schedules background tournament simulation at random 5/15/30/120-minute intervals and creates tournaments silently', async () => {
    vi.useFakeTimers();
    try {
      venueRepo.find.mockResolvedValue([
        {
          id: 'venue-1',
          city: 'Medellín',
        },
      ]);

      const firstMinutes = service.scheduleNextTournamentSimulation();
      expect(BACKGROUND_TOURNAMENT_INTERVALS_MINUTES).toContain(firstMinutes);

      // Re-scheduling replaces active timer cleanly
      const secondMinutes = service.scheduleNextTournamentSimulation();
      expect(BACKGROUND_TOURNAMENT_INTERVALS_MINUTES).toContain(secondMinutes);

      await vi.advanceTimersByTimeAsync(secondMinutes * 60_000);
      expect(tournamentRepo.save).toHaveBeenCalled();

      // Fallback when there are no venues yet
      venueRepo.find.mockResolvedValueOnce([]);
      const createdFallback = await service.runBackgroundTournamentSimulation();
      expect(createdFallback).not.toBeNull();

      // Graceful error handling (Error & non-Error)
      venueRepo.find.mockRejectedValueOnce(new Error('db down'));
      const errored = await service.runBackgroundTournamentSimulation();
      expect(errored).toBeNull();

      venueRepo.find.mockRejectedValueOnce('string error');
      expect(await service.runBackgroundTournamentSimulation()).toBeNull();

      // onApplicationBootstrap executes seedDemoCatalog safely
      await service.onApplicationBootstrap();
      vi.spyOn(service, 'seedDemoCatalog').mockRejectedValueOnce(
        new Error('boot fail'),
      );
      await expect(service.onApplicationBootstrap()).resolves.toBeUndefined();

      service.onModuleDestroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
