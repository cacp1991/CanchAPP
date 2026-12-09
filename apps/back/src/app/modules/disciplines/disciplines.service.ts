import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateDisciplineDto } from './dto/create-discipline.dto';
import { UpdateDisciplineDto } from './dto/update-discipline.dto';
import { Discipline } from './entities/discipline.entity';

@Injectable()
export class DisciplinesService {
  constructor(
    @InjectRepository(Discipline)
    private readonly disciplineRepository: Repository<Discipline>,
  ) {}

  findAll(activeOnly?: boolean): Promise<Discipline[]> {
    if (activeOnly !== undefined) {
      return this.disciplineRepository.find({
        where: { is_active: activeOnly },
        order: { display_order: 'ASC', name: 'ASC' },
      });
    }
    return this.disciplineRepository.find({
      order: { display_order: 'ASC', name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Discipline> {
    const discipline = await this.disciplineRepository.findOneBy({ id });
    if (!discipline) {
      throw new NotFoundException(`Disciplina con id ${id} no encontrada`);
    }
    return discipline;
  }

  async create(data: CreateDisciplineDto): Promise<Discipline> {
    const slug = (data.slug ?? '').trim().toLowerCase();
    const name = (data.name ?? '').trim();
    if (!slug || !name) {
      throw new BadRequestException(
        'El slug y el nombre de la disciplina son obligatorios',
      );
    }

    const bySlug = await this.disciplineRepository.findOneBy({ slug });
    if (bySlug) {
      throw new ConflictException(`Ya existe una disciplina con slug ${slug}`);
    }

    const byName = await this.disciplineRepository.findOneBy({ name });
    if (byName) {
      throw new ConflictException(
        `Ya existe una disciplina con nombre ${name}`,
      );
    }

    const discipline = this.disciplineRepository.create({
      slug,
      name,
      icon: data.icon ?? 'pi-circle',
      image_url: data.image_url ?? '',
      display_order: data.display_order ?? 0,
      is_active: data.is_active ?? true,
    });
    return this.disciplineRepository.save(discipline);
  }

  async update(id: string, data: UpdateDisciplineDto): Promise<Discipline> {
    const existing = await this.findOne(id);
    if (
      data.slug !== undefined &&
      data.slug.trim().toLowerCase() !== existing.slug
    ) {
      const normalized = data.slug.trim().toLowerCase();
      const dupSlug = await this.disciplineRepository.findOneBy({
        slug: normalized,
      });
      if (dupSlug) {
        throw new ConflictException(
          `Ya existe una disciplina con slug ${normalized}`,
        );
      }
      data.slug = normalized;
    }

    if (data.name !== undefined && data.name.trim() !== existing.name) {
      const trimmedName = data.name.trim();
      const dupName = await this.disciplineRepository.findOneBy({
        name: trimmedName,
      });
      if (dupName) {
        throw new ConflictException(
          `Ya existe una disciplina con nombre ${trimmedName}`,
        );
      }
      data.name = trimmedName;
    }

    const merged = this.disciplineRepository.merge(existing, data);
    return this.disciplineRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    const result = await this.disciplineRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Disciplina con id ${id} no encontrada`);
    }
  }
}
