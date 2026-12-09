import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoSeedService, PROJECT_DISCIPLINES } from './demo-seed.service';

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
});
