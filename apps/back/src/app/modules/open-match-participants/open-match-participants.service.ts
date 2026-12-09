import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OpenMatch } from '../open-matches/entities/open-match.entity';
import { CreateOpenMatchParticipantDto } from './dto/create-open-match-participant.dto';
import { UpdateOpenMatchParticipantDto } from './dto/update-open-match-participant.dto';
import { OpenMatchParticipant } from './entities/open-match-participant.entity';

@Injectable()
export class OpenMatchParticipantsService {
  constructor(
    @InjectRepository(OpenMatchParticipant)
    private readonly participantRepository: Repository<OpenMatchParticipant>,
    @InjectRepository(OpenMatch)
    private readonly openMatchRepository: Repository<OpenMatch>,
  ) {}

  findAll(matchId?: string, userId?: string): Promise<OpenMatchParticipant[]> {
    const where: Partial<OpenMatchParticipant> = {};
    if (matchId) where.match_id = matchId;
    if (userId) where.user_id = userId;
    return this.participantRepository.find({
      where,
      order: { joined_at: 'ASC' },
    });
  }

  async findOne(
    matchId: string,
    userId: string,
  ): Promise<OpenMatchParticipant> {
    const participant = await this.participantRepository.findOneBy({
      match_id: matchId,
      user_id: userId,
    });
    if (!participant) {
      throw new NotFoundException(
        `Participante (${matchId}, ${userId}) no encontrado`,
      );
    }
    return participant;
  }

  async create(
    data: CreateOpenMatchParticipantDto,
  ): Promise<OpenMatchParticipant> {
    const match = await this.openMatchRepository.findOneBy({
      id: data.match_id,
    });
    if (!match) {
      throw new NotFoundException(
        `Partido abierto con id ${data.match_id} no encontrado`,
      );
    }

    const existing = await this.participantRepository.findOneBy({
      match_id: data.match_id,
      user_id: data.user_id,
    });
    if (existing) {
      throw new ConflictException(
        'El jugador ya se encuentra unido a este partido (CA-13.3)',
      );
    }

    if (match.status === 'Cancelado' || match.slots_remaining <= 0) {
      throw new BadRequestException(
        'El partido no tiene cupos disponibles o está cancelado (CA-13.4)',
      );
    }

    const participant = this.participantRepository.create({
      match_id: data.match_id,
      user_id: data.user_id,
    });
    const saved = await this.participantRepository.save(participant);

    match.slots_remaining -= 1;
    if (match.slots_remaining === 0) {
      match.status = 'Completo';
    }
    await this.openMatchRepository.save(match);

    return saved;
  }

  async update(
    matchId: string,
    userId: string,
    data: UpdateOpenMatchParticipantDto,
  ): Promise<OpenMatchParticipant> {
    const existing = await this.findOne(matchId, userId);
    const patch: Partial<OpenMatchParticipant> = {};
    if (data.joined_at !== undefined) {
      patch.joined_at = new Date(data.joined_at);
    }
    const merged = this.participantRepository.merge(existing, patch);
    return this.participantRepository.save(merged);
  }

  async remove(matchId: string, userId: string): Promise<void> {
    const existing = await this.findOne(matchId, userId);
    await this.participantRepository.delete({
      match_id: existing.match_id,
      user_id: existing.user_id,
    });

    const match = await this.openMatchRepository.findOneBy({ id: matchId });
    if (match && match.status !== 'Cancelado') {
      match.slots_remaining = Math.min(
        match.max_players,
        match.slots_remaining + 1,
      );
      if (match.slots_remaining > 0 && match.status === 'Completo') {
        match.status = 'Abierto';
      }
      await this.openMatchRepository.save(match);
    }
  }
}
