import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Court } from '../courts/entities/court.entity';
import { CreateVenueWithCourtDto } from './dto/create-venue-with-court.dto';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { Venue } from './entities/venue.entity';

export interface VenueBounds {
  neLat: number;
  neLng: number;
  swLat: number;
  swLng: number;
}

export interface VenueFilterOptions {
  q?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  bounds?: VenueBounds;
}

export interface VenueWithDistance extends Venue {
  distance_km?: number;
}

export interface VenueMapCourtSummary {
  id: string;
  name: string;
  discipline_id: string;
  hourly_rate_cop: number;
  open_time: string;
  close_time: string;
}

export interface VenueMapSummary extends VenueWithDistance {
  courts_count: number;
  min_hourly_rate_cop: number | null;
  courts: VenueMapCourtSummary[];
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

function isValidBounds(bounds?: VenueBounds): bounds is VenueBounds {
  if (!bounds) return false;
  return (
    Number.isFinite(bounds.neLat) &&
    Number.isFinite(bounds.neLng) &&
    Number.isFinite(bounds.swLat) &&
    Number.isFinite(bounds.swLng)
  );
}

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue)
    private readonly venueRepository: Repository<Venue>,
    @Optional()
    @InjectRepository(Court)
    private readonly courtRepository?: Repository<Court>,
    @Optional()
    private readonly dataSource?: DataSource,
  ) {}

  getMapConfig(): { mapbox_access_token: string; configured: boolean } {
    const token = (process.env.MAPBOX_ACCESS_TOKEN ?? '').trim();
    return {
      mapbox_access_token: token,
      configured: token.startsWith('pk.'),
    };
  }

  async findAll(filters?: VenueFilterOptions): Promise<VenueWithDistance[]> {
    const all = await this.venueRepository.find({ order: { name: 'ASC' } });
    const q = filters?.q?.trim().toLowerCase();
    const city = filters?.city?.trim().toLowerCase();
    const bounds = isValidBounds(filters?.bounds) ? filters?.bounds : undefined;

    let filtered = all.filter((venue) => {
      if (city && venue.city.toLowerCase() !== city) {
        return false;
      }
      if (q) {
        const haystack =
          `${venue.name} ${venue.neighborhood} ${venue.city} ${venue.department ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }
      if (bounds) {
        const vLat = Number(venue.latitude);
        const vLng = Number(venue.longitude);
        if (
          vLat < bounds.swLat ||
          vLat > bounds.neLat ||
          vLng < bounds.swLng ||
          vLng > bounds.neLng
        ) {
          return false;
        }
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
      let withDist: VenueWithDistance[] = filtered.map((venue) => ({
        ...venue,
        distance_km: haversineKm(
          originLat,
          originLng,
          Number(venue.latitude),
          Number(venue.longitude),
        ),
      }));

      if (
        filters.radiusKm !== undefined &&
        Number.isFinite(filters.radiusKm) &&
        filters.radiusKm > 0
      ) {
        const maxKm = filters.radiusKm;
        withDist = withDist.filter((v) => (v.distance_km ?? 0) <= maxKm);
      }

      filtered = withDist.sort(
        (a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0),
      );
    }

    return filtered;
  }

  async findForMap(filters?: VenueFilterOptions): Promise<VenueMapSummary[]> {
    const venues = await this.findAll(filters);
    const activeCourts = this.courtRepository
      ? await this.courtRepository.find({ where: { is_active: true } })
      : [];

    const courtsByVenue = new Map<string, VenueMapCourtSummary[]>();
    for (const court of activeCourts) {
      const list = courtsByVenue.get(court.venue_id) ?? [];
      list.push({
        id: court.id,
        name: court.name,
        discipline_id: court.discipline_id,
        hourly_rate_cop: Number(court.hourly_rate_cop),
        open_time: court.open_time,
        close_time: court.close_time,
      });
      courtsByVenue.set(court.venue_id, list);
    }

    return venues.map((venue) => {
      const courts = courtsByVenue.get(venue.id) ?? [];
      const minRate =
        courts.length > 0
          ? Math.min(...courts.map((c) => c.hourly_rate_cop))
          : null;
      return {
        ...venue,
        courts_count: courts.length,
        min_hourly_rate_cop: minRate,
        courts,
      };
    });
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
      territory_type: data.territory_type ?? 'urbano',
      department: data.department ?? null,
      is_mock_data: data.is_mock_data ?? false,
    });
    return this.venueRepository.save(venue);
  }

  async createWithCourt(
    data: CreateVenueWithCourtDto,
  ): Promise<{ venue: Venue; court: Court }> {
    const venueName = (data.venue_name ?? '').trim();
    const courtName = (data.court_name ?? '').trim();
    if (!venueName) {
      throw new BadRequestException('El nombre de la sede es obligatorio');
    }
    if (!courtName) {
      throw new BadRequestException('El nombre de la cancha es obligatorio');
    }
    validateCoordinates(Number(data.latitude), Number(data.longitude));
    if (Number(data.hourly_rate_cop) <= 0) {
      throw new BadRequestException(
        'La tarifa por hora debe ser mayor a cero (CA-15.2)',
      );
    }
    if (data.open_time >= data.close_time) {
      throw new BadRequestException(
        'La hora de apertura debe ser menor que la hora de cierre (CA-15.1)',
      );
    }

    const persist = async (
      venueRepo: Repository<Venue>,
      courtRepo?: Repository<Court>,
    ): Promise<{ venue: Venue; court: Court }> => {
      let venue = await venueRepo.findOneBy({ name: venueName });
      if (!venue) {
        venue = await venueRepo.save(
          venueRepo.create({
            admin_user_id: data.admin_user_id,
            name: venueName,
            neighborhood: data.neighborhood,
            city: data.city,
            department: data.department ?? null,
            territory_type: data.territory_type ?? 'urbano',
            address: data.address,
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
            is_mock_data: data.is_mock_data ?? false,
          }),
        );
      }

      if (!courtRepo) {
        throw new BadRequestException(
          'El repositorio de canchas no está disponible para creación compuesta',
        );
      }

      const dupCourt = await courtRepo.findOneBy({
        venue_id: venue.id,
        name: courtName,
      });
      if (dupCourt) {
        throw new ConflictException(
          `Ya existe una cancha llamada "${courtName}" en la sede seleccionada (CA-15.3)`,
        );
      }

      const court = await courtRepo.save(
        courtRepo.create({
          venue_id: venue.id,
          discipline_id: data.discipline_id,
          name: courtName,
          open_time: data.open_time,
          close_time: data.close_time,
          hourly_rate_cop: Number(data.hourly_rate_cop),
          is_active: true,
        }),
      );

      return { venue, court };
    };

    if (this.dataSource) {
      return this.dataSource.transaction(async (manager) =>
        persist(manager.getRepository(Venue), manager.getRepository(Court)),
      );
    }

    return persist(this.venueRepository, this.courtRepository);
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
      const duplicated = await this.venueRepository.findOneBy({
        name: trimmed,
      });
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
