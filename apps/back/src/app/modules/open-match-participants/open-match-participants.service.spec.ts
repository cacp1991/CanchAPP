import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenMatch } from '../open-matches/entities/open-match.entity';
import { OpenMatchParticipant } from './entities/open-match-participant.entity';
import { OpenMatchParticipantsService } from './open-match-participants.service';

describe('OpenMatchParticipantsService', () => {
  let participantRepo: {
    find: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    merge: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let matchRepo: {
    findOneBy: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let service: OpenMatchParticipantsService;

  beforeEach(() => {
    participantRepo = {
      find: vi.fn(),
      findOneBy: vi.fn(),
      create: vi.fn(
        (d: Partial<OpenMatchParticipant>) => d as OpenMatchParticipant,
      ),
      save: vi.fn(async (d: OpenMatchParticipant) => d),
      merge: vi.fn(
        (t: OpenMatchParticipant, p: Partial<OpenMatchParticipant>) => ({
          ...t,
          ...p,
        }),
      ),
      delete: vi.fn(),
    };
    matchRepo = {
      findOneBy: vi.fn(),
      save: vi.fn(async (m: OpenMatch) => m),
    };
    service = new OpenMatchParticipantsService(
      participantRepo as never,
      matchRepo as never,
    );
  });

  it('prevents duplicate join and decrements slots atomically (CA-13.3/CA-13.4)', async () => {
    const match = {
      id: 'm1',
      max_players: 4,
      slots_remaining: 1,
      status: 'Abierto',
    } as OpenMatch;
    matchRepo.findOneBy.mockResolvedValue(match);
    participantRepo.findOneBy.mockResolvedValueOnce(null);

    const joined = await service.create({ match_id: 'm1', user_id: 'u2' });
    expect(joined.user_id).toBe('u2');
    expect(match.slots_remaining).toBe(0);
    expect(match.status).toBe('Completo');

    participantRepo.findOneBy.mockResolvedValueOnce({
      match_id: 'm1',
      user_id: 'u2',
    });
    await expect(
      service.create({ match_id: 'm1', user_id: 'u2' }),
    ).rejects.toThrow(ConflictException);

    participantRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({ match_id: 'm1', user_id: 'u3' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('restores slot on remove and handles not found cases', async () => {
    participantRepo.find.mockResolvedValue([]);
    await service.findAll('m1', 'u1');

    const match = {
      id: 'm1',
      max_players: 4,
      slots_remaining: 0,
      status: 'Completo',
    } as OpenMatch;
    participantRepo.findOneBy.mockResolvedValueOnce({
      match_id: 'm1',
      user_id: 'u2',
    });
    matchRepo.findOneBy.mockResolvedValueOnce(match);

    await service.remove('m1', 'u2');
    expect(match.slots_remaining).toBe(1);
    expect(match.status).toBe('Abierto');

    participantRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('m1', 'missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('handles findAll without filters, missing match on create, update, and remove when cancelled', async () => {
    participantRepo.find.mockResolvedValue([]);
    await service.findAll();
    expect(participantRepo.find).toHaveBeenCalledWith({
      where: {},
      order: { joined_at: 'ASC' },
    });

    matchRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({ match_id: 'missing', user_id: 'u1' }),
    ).rejects.toThrow(NotFoundException);

    const existing = {
      match_id: 'm1',
      user_id: 'u1',
      joined_at: new Date('2026-01-01T10:00:00Z'),
    };
    participantRepo.findOneBy.mockResolvedValue(existing);
    const updated = await service.update('m1', 'u1', {
      joined_at: '2026-01-02T12:00:00Z',
    });
    expect(updated.joined_at).toEqual(new Date('2026-01-02T12:00:00Z'));

    await expect(service.update('m1', 'u1', {})).resolves.toBeDefined();

    matchRepo.findOneBy.mockResolvedValueOnce({
      id: 'm1',
      max_players: 4,
      slots_remaining: 2,
      status: 'Cancelado',
    } as OpenMatch);
    await service.remove('m1', 'u1');
    expect(matchRepo.save).not.toHaveBeenCalled();
  });
});
