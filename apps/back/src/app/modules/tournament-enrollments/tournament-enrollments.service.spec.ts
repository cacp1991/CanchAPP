import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { TournamentEnrollment } from './entities/tournament-enrollment.entity';
import { TournamentEnrollmentsService } from './tournament-enrollments.service';

describe('TournamentEnrollmentsService', () => {
  let enrollmentRepo: {
    find: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    merge: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let tournamentRepo: {
    findOneBy: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let service: TournamentEnrollmentsService;

  beforeEach(() => {
    enrollmentRepo = {
      find: vi.fn(),
      findOneBy: vi.fn(),
      create: vi.fn(
        (d: Partial<TournamentEnrollment>) => d as TournamentEnrollment,
      ),
      save: vi.fn(async (d: TournamentEnrollment) => d),
      merge: vi.fn(
        (t: TournamentEnrollment, p: Partial<TournamentEnrollment>) => ({
          ...t,
          ...p,
        }),
      ),
      delete: vi.fn(),
    };
    tournamentRepo = {
      findOneBy: vi.fn(),
      save: vi.fn(async (t: Tournament) => t),
    };
    service = new TournamentEnrollmentsService(
      enrollmentRepo as never,
      tournamentRepo as never,
    );
  });

  it('prevents duplicate enrollment and closes tournament when last slot fills (CA-14.3/CA-14.4)', async () => {
    const tournament = {
      id: 't1',
      max_slots: 16,
      slots_remaining: 1,
      status: 'Abierto',
    } as Tournament;
    tournamentRepo.findOneBy.mockResolvedValue(tournament);
    enrollmentRepo.findOneBy.mockResolvedValueOnce(null);

    const enrolled = await service.create({
      tournament_id: 't1',
      user_id: 'u1',
      team_name: 'Los Cracks',
    });
    expect(enrolled.team_name).toBe('Los Cracks');
    expect(tournament.slots_remaining).toBe(0);
    expect(tournament.status).toBe('Cerrado');

    enrollmentRepo.findOneBy.mockResolvedValueOnce({
      tournament_id: 't1',
      user_id: 'u1',
    });
    await expect(
      service.create({ tournament_id: 't1', user_id: 'u1' }),
    ).rejects.toThrow(ConflictException);

    enrollmentRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({ tournament_id: 't1', user_id: 'u2' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('updates team_name, restores slot on remove, and throws on missing', async () => {
    enrollmentRepo.find.mockResolvedValue([]);
    await service.findAll('t1', 'u1');

    const tournament = {
      id: 't1',
      max_slots: 16,
      slots_remaining: 0,
      status: 'Cerrado',
    } as Tournament;
    enrollmentRepo.findOneBy.mockResolvedValue({
      tournament_id: 't1',
      user_id: 'u1',
      team_name: 'Viejo',
    });
    await expect(
      service.update('t1', 'u1', { team_name: 'Nuevo Equipo' }),
    ).resolves.toBeDefined();

    tournamentRepo.findOneBy.mockResolvedValueOnce(tournament);
    await service.remove('t1', 'u1');
    expect(tournament.slots_remaining).toBe(1);
    expect(tournament.status).toBe('Abierto');

    enrollmentRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('t1', 'missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('handles findAll without filters, missing tournament on create, update edge cases, and finalizado remove', async () => {
    enrollmentRepo.find.mockResolvedValue([]);
    await service.findAll();
    expect(enrollmentRepo.find).toHaveBeenCalledWith({
      where: {},
      order: { enrolled_at: 'ASC' },
    });

    tournamentRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({ tournament_id: 'missing', user_id: 'u1' }),
    ).rejects.toThrow(NotFoundException);

    const existing = {
      tournament_id: 't1',
      user_id: 'u1',
      team_name: 'Original',
    };
    enrollmentRepo.findOneBy.mockResolvedValue(existing);

    const kept = await service.update('t1', 'u1', {});
    expect(kept.team_name).toBe('Original');

    const cleared = await service.update('t1', 'u1', { team_name: '   ' });
    expect(cleared.team_name).toBeNull();

    tournamentRepo.findOneBy.mockResolvedValueOnce({
      id: 't1',
      max_slots: 16,
      slots_remaining: 4,
      status: 'Finalizado',
    } as Tournament);
    await service.remove('t1', 'u1');
    expect(tournamentRepo.save).not.toHaveBeenCalled();
  });
});
