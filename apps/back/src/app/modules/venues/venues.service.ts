import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { Venue } from './entities/venue.entity';

export interface VenueFilterOptions {
  q?: string;
  city?: string;
  lat?: number;
  lng?: number;
}

export interface VenueWithDistance extends Venue {
  distance_km?: number;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

function validateCoordinates(lat: number, lng: number): void {
  if (Number.isNaN(lat) || lat < -90 || lat > 90) {
    throw new BadRequestException('La latitud debe estar entre -90 y 90');
  }
  if (Number.isNaN(lng) || lng < -180 || lng > 180) {
    throw new BadRequestException('La longitud debe estar entre -180 y 180');
  }
}

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue)
    private readonly venueRepository: Repository<Venue>,
  ) {}

  async findAll(filters?: VenueFilterOptions): Promise<VenueWithDistance[]> {
    const all = await this.venueRepository.find({ order: { name: 'ASC' } });
    const q = filters?.q?.trim().toLowerCase();
    const city = filters?.city?.trim().toLowerCase();

    let filtered = all.filter((venue) => {
      if (city && venue.city.toLowerCase() !== city) {
        return false;
      }
      if (q) {
        const haystack = `${venue.name} ${venue.neighborhood} ${venue.city}`.toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });

    if (
      filters?.lat !== undefined &&
      filters?.lng !== undefined &&
      !Number.isNaN(filters.lat) &&
      !Number.isNaN(filters.lng)
    ) {
      const originLat = filters.lat;
      const originLng = filters.lng;
      filtered = filtered
        .map((venue) => ({
          ...venue,
          distance_km: haversineKm(
            originLat,
            originLng,
            Number(venue.latitude),
            Number(venue.longitude),
          ),
        }))
        .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
    }

    return filtered;
  }

  async findOne(id: string): Promise<Venue> {
    const venue = await this.venueRepository.findOneBy({ id });
    if (!venue) {
      throw new NotFoundException(`Sede con id ${id} no encontrada`);
    }
    return venue;
  }

  async create(data: CreateVenueDto): Promise<Venue> {
    const name = (data.name ?? '').trim();
    if (!name) {
      throw new BadRequestException('El nombre de la sede es obligatorio');
    }
    validateCoordinates(Number(data.latitude), Number(data.longitude));

    const existing = await this.venueRepository.findOneBy({ name });
    if (existing) {
      throw new ConflictException(`Ya existe una sede con el nombre ${name}`);
    }

    const venue = this.venueRepository.create({
      ...data,
      name,
    });
    return this.venueRepository.save(venue);
  }

  async update(id: string, data: UpdateVenueDto): Promise<Venue> {
    const existing = await this.findOne(id);
    if (data.latitude !== undefined || data.longitude !== undefined) {
      validateCoordinates(
        Number(data.latitude ?? existing.latitude),
        Number(data.longitude ?? existing.longitude),
      );
    }

    if (data.name !== undefined && data.name.trim() !== existing.name) {
      const trimmed = data.name.trim();
      const duplicated = await this.venueRepository.findOneBy({ name: trimmed });
      if (duplicated) {
        throw new ConflictException(
          `Ya existe una sede con el nombre ${trimmed}`,
        );
      }
      data.name = trimmed;
    }

    const merged = this.venueRepository.merge(existing, data);
    return this.venueRepository.save(merged);
  }

  async remove(id: string): Promise<void> {
    const result = await this.venueRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Sede con id ${id} no encontrada`);
    }
  }
}
