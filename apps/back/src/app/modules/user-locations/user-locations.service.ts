import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserLocationDto } from './dto/create-user-location.dto';
import { UpdateUserLocationDto } from './dto/update-user-location.dto';
import { UserLocation } from './entities/user-location.entity';

function validateCoords(lat: number, lng: number): void {
  if (Number.isNaN(lat) || lat < -90 || lat > 90) {
    throw new BadRequestException('La latitud debe estar entre -90 y 90');
  }
  if (Number.isNaN(lng) || lng < -180 || lng > 180) {
    throw new BadRequestException('La longitud debe estar entre -180 y 180');
  }
}

@Injectable()
export class UserLocationsService {
  constructor(
    @InjectRepository(UserLocation)
    private readonly locationRepository: Repository<UserLocation>,
  ) {}

  findAll(userId?: string): Promise<UserLocation[]> {
    return this.locationRepository.find({
      where: userId ? { user_id: userId } : {},
      order: { is_default: 'DESC', created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<UserLocation> {
    const location = await this.locationRepository.findOneBy({ id });
    if (!location) {
      throw new NotFoundException(`Ubicación con id ${id} no encontrada`);
    }
    return location;
  }

  async create(data: CreateUserLocationDto): Promise<UserLocation> {
    const label = (data.label ?? '').trim();
    const city = (data.city ?? '').trim();
    if (!label) {
      throw new BadRequestException(
        'La etiqueta de la ubicación es obligatoria',
      );
    }
    if (!city) {
      throw new BadRequestException('La ciudad o municipio es obligatorio');
    }

    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    validateCoords(lat, lng);

    if (data.is_default) {
      await this.locationRepository.update(
        { user_id: data.user_id },
        { is_default: false },
      );
    }

    const entity = this.locationRepository.create({
      user_id: data.user_id,
      label,
      territory_type: data.territory_type ?? 'ciudad',
      city,
      neighborhood: data.neighborhood ?? null,
      latitude: lat,
      longitude: lng,
      is_default: Boolean(data.is_default),
    });
    return this.locationRepository.save(entity);
  }

  async update(id: string, data: UpdateUserLocationDto): Promise<UserLocation> {
    const existing = await this.findOne(id);
    if (data.latitude !== undefined || data.longitude !== undefined) {
      validateCoords(
        Number(data.latitude ?? existing.latitude),
        Number(data.longitude ?? existing.longitude),
      );
    }

    if (data.is_default === true) {
      await this.locationRepository.update(
        { user_id: existing.user_id },
        { is_default: false },
      );
    }

    const merged = this.locationRepository.merge(existing, {
      ...data,
      label: data.label !== undefined ? data.label.trim() : existing.label,
      city: data.city !== undefined ? data.city.trim() : existing.city,
    });
    return this.locationRepository.save(merged);
  }

  async setDefault(id: string): Promise<UserLocation> {
    const target = await this.findOne(id);
    await this.locationRepository.update(
      { user_id: target.user_id },
      { is_default: false },
    );
    target.is_default = true;
    return this.locationRepository.save(target);
  }

  async remove(id: string): Promise<void> {
    const result = await this.locationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Ubicación con id ${id} no encontrada`);
    }
  }
}
