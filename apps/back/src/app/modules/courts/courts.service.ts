import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginationFindOptions,
  PaginationQuery,
} from '../../common/utils/pagination.util';
import { CreateCourtDto } from './dto/create-court.dto';
import { UpdateCourtDto } from './dto/update-court.dto';
import { Court } from './entities/court.entity';

export interface CourtFilterOptions extends PaginationQuery {
  venueId?: string;
  disciplineId?: string;
  active?: boolean;
}

@Injectable()
export class CourtsService {
  constructor(
    @InjectRepository(Court)
    private readonly courtRepository: Repository<Court>,
  ) {}

  findAll(filters?: CourtFilterOptions): Promise<Court[]> {
    const where: Partial<Court> = {};
    if (filters?.venueId) where.venue_id = filters.venueId;
    if (filters?.disciplineId) where.discipline_id = filters.disciplineId;
    if (filters?.active !== undefined) where.is_active = filters.active;
    return this.courtRepository.find({
      where,
      order: { name: 'ASC' },
      ...buildPaginationFindOptions(filters),
    });
  }

  async findOne(id: string): Promise<Court> {
    const court = await this.courtRepository.findOneBy({ id });
    if (!court) {
      throw new NotFoundException(`Cancha con id ${id} no encontrada`);
    }
    return court;
  }

  async create(data: CreateCourtDto): Promise<Court> {
    const name = (data.name ?? '').trim();
    if (!name) {
      throw new BadRequestException('El nombre de la cancha es obligatorio');
    }

    if (Number(data.hourly_rate_cop) <= 0) {
      throw new BadRequestException('La tarifa por hora debe ser mayor a cero');
    }

    if (data.open_time >= data.close_time) {
      throw new BadRequestException(
        'La hora de apertura debe ser menor que la hora de cierre',
      );
    }

    const existing = await this.courtRepository.findOneBy({
      venue_id: data.venue_id,
      name,
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe una cancha llamada "${name}" en la sede seleccionada`,
      );
    }

    const court = this.courtRepository.create({
      ...data,
      name,
      is_active: data.is_active ?? true,
    });
    return this.courtRepository.save(court);
  }

  async update(id: string, data: UpdateCourtDto): Promise<Court> {
    const existing = await this.findOne(id);
    const nextOpen = data.open_time ?? existing.open_time;
    const nextClose = data.close_time ?? existing.close_time;
    if (nextOpen >= nextClose) {
      throw new BadRequestException(
        'La hora de apertura debe ser menor que la hora de cierre',
      );
    }

    if (
      data.hourly_rate_cop !== undefined &&
      Number(data.hourly_rate_cop) <= 0
    ) {
      throw new BadRequestException('La tarifa por hora debe ser mayor a cero');
    }

    if (data.name !== undefined && data.name.trim() !== existing.name) {
      const trimmed = data.name.trim();
      const dup = await this.courtRepository.findOneBy({
        venue_id: existing.venue_id,
        name: trimmed,
      });
      if (dup) {
        throw new ConflictException(
          `Ya existe una cancha llamada "${trimmed}" en esta sede`,
        );
      }
      data.name = trimmed;
    }

    const merged = this.courtRepository.merge(existing, data);
    return this.courtRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    const result = await this.courtRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Cancha con id ${id} no encontrada`);
    }
  }
}
