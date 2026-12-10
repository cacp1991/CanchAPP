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
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';
import { Tournament, TournamentStatus } from './entities/tournament.entity';

export interface TournamentFilterOptions extends PaginationQuery {
  disciplineId?: string;
  venueId?: string;
  status?: TournamentStatus;
}

const MIN_SLOTS = 2;
const MAX_SLOTS = 64;

@Injectable()
export class TournamentsService {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepository: Repository<Tournament>,
  ) {}

  findAll(filters?: TournamentFilterOptions): Promise<Tournament[]> {
    const where: FindOptionsWhere<Tournament> = {};
    if (filters?.disciplineId) where.discipline_id = filters.disciplineId;
    if (filters?.venueId) where.venue_id = filters.venueId;
    if (filters?.status) where.status = filters.status;
    return this.tournamentRepository.find({
      where,
      order: { event_date: 'ASC' },
      ...buildPaginationFindOptions(filters),
    });
  }

  async findOne(id: string): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findOneBy({ id });
    if (!tournament) {
      throw new NotFoundException(`Torneo con id ${id} no encontrado`);
    }
    return tournament;
  }

  create(data: CreateTournamentDto): Promise<Tournament> {
    const name = (data.name ?? '').trim();
    if (!name) {
      throw new BadRequestException('El nombre del torneo es obligatorio');
    }

    if (data.max_slots < MIN_SLOTS || data.max_slots > MAX_SLOTS) {
      throw new BadRequestException(
        'La cantidad máxima de cupos debe estar entre 2 y 64',
      );
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    if (data.event_date <= todayIso) {
      throw new BadRequestException(
        'La fecha del torneo debe ser posterior a hoy',
      );
    }

    if (Number(data.prize_cop) < 0) {
      throw new BadRequestException('El premio en COP no puede ser negativo');
    }

    const slots = data.slots_remaining ?? data.max_slots;
    if (slots < 0 || slots > data.max_slots) {
      throw new BadRequestException(
        'Los cupos disponibles deben estar entre 0 y max_slots',
      );
    }

    const tournament = this.tournamentRepository.create({
      created_by_admin_id: data.created_by_admin_id,
      venue_id: data.venue_id,
      discipline_id: data.discipline_id,
      name,
      event_date: data.event_date,
      prize_cop: data.prize_cop,
      max_slots: data.max_slots,
      slots_remaining: slots,
      status: data.status ?? (slots === 0 ? 'Cerrado' : 'Abierto'),
      image_url: data.image_url ?? null,
    });
    return this.tournamentRepository.save(tournament);
  }

  async update(id: string, data: UpdateTournamentDto): Promise<Tournament> {
    const existing = await this.findOne(id);
    const nextMax = data.max_slots ?? existing.max_slots;
    const nextSlots = data.slots_remaining ?? existing.slots_remaining;
    if (nextMax < MIN_SLOTS || nextMax > MAX_SLOTS) {
      throw new BadRequestException(
        'La cantidad máxima de cupos debe estar entre 2 y 64',
      );
    }
    if (nextSlots < 0 || nextSlots > nextMax) {
      throw new BadRequestException(
        'Los cupos disponibles deben estar entre 0 y max_slots',
      );
    }
    if (data.prize_cop !== undefined && Number(data.prize_cop) < 0) {
      throw new BadRequestException('El premio en COP no puede ser negativo');
    }

    const merged = this.tournamentRepository.merge(existing, data);
    return this.tournamentRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    const result = await this.tournamentRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Torneo con id ${id} no encontrado`);
    }
  }
}
