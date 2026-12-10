import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import {
  buildPaginationFindOptions,
  PaginationQuery,
} from '../../common/utils/pagination.util';
import { CreateOpenMatchDto } from './dto/create-open-match.dto';
import { UpdateOpenMatchDto } from './dto/update-open-match.dto';
import {
  OpenMatch,
  OpenMatchSkillLevel,
  OpenMatchStatus,
} from './entities/open-match.entity';

export interface OpenMatchFilterOptions extends PaginationQuery {
  disciplineId?: string;
  skillLevel?: OpenMatchSkillLevel;
  status?: OpenMatchStatus;
}

@Injectable()
export class OpenMatchesService {
  constructor(
    @InjectRepository(OpenMatch)
    private readonly openMatchRepository: Repository<OpenMatch>,
  ) {}

  findAll(filters?: OpenMatchFilterOptions): Promise<OpenMatch[]> {
    const where: FindOptionsWhere<OpenMatch> = {};
    if (filters?.disciplineId) where.discipline_id = filters.disciplineId;
    if (filters?.skillLevel) where.skill_level = filters.skillLevel;
    if (filters?.status) where.status = filters.status;
    return this.openMatchRepository.find({
      where,
      order: { starts_at: 'ASC' },
      ...buildPaginationFindOptions(filters),
    });
  }

  async findOne(id: string): Promise<OpenMatch> {
    const match = await this.openMatchRepository.findOneBy({ id });
    if (!match) {
      throw new NotFoundException(`Partido abierto con id ${id} no encontrado`);
    }
    return match;
  }

  create(data: CreateOpenMatchDto): Promise<OpenMatch> {
    if (data.max_players < 2) {
      throw new BadRequestException(
        'El máximo de jugadores debe ser al menos 2',
      );
    }
    const slots = data.slots_remaining ?? data.max_players - 1;
    if (slots < 0 || slots > data.max_players) {
      throw new BadRequestException(
        'Los cupos disponibles deben estar entre 0 y max_players',
      );
    }

    const match = this.openMatchRepository.create({
      creator_user_id: data.creator_user_id,
      court_id: data.court_id,
      discipline_id: data.discipline_id,
      starts_at: new Date(data.starts_at),
      skill_level: data.skill_level,
      max_players: data.max_players,
      slots_remaining: slots,
      status: data.status ?? (slots === 0 ? 'Completo' : 'Abierto'),
      image_url: data.image_url ?? null,
    });
    return this.openMatchRepository.save(match);
  }

  async update(id: string, data: UpdateOpenMatchDto): Promise<OpenMatch> {
    const existing = await this.findOne(id);
    const nextMax = data.max_players ?? existing.max_players;
    const nextSlots = data.slots_remaining ?? existing.slots_remaining;
    if (nextMax < 2 || nextSlots < 0 || nextSlots > nextMax) {
      throw new BadRequestException('Cupos o máximo de jugadores inválidos');
    }

    const patch: Partial<OpenMatch> = {
      ...data,
      starts_at:
        data.starts_at !== undefined
          ? new Date(data.starts_at)
          : existing.starts_at,
    };
    const merged = this.openMatchRepository.merge(existing, patch);
    return this.openMatchRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    const result = await this.openMatchRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Partido abierto con id ${id} no encontrado`);
    }
  }
}
