import { fakerES as faker } from '@faker-js/faker';
import {
  BadRequestException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Court } from '../courts/entities/court.entity';
import { Discipline } from '../disciplines/entities/discipline.entity';
import {
  OpenMatch,
  OpenMatchSkillLevel,
} from '../open-matches/entities/open-match.entity';
import { Payment } from '../payments/entities/payment.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { Venue } from '../venues/entities/venue.entity';
import { BootstrapPointDto } from './dto/bootstrap-point.dto';
import { SeedCatalogDto } from './dto/seed-catalog.dto';

export interface DemoDisciplineSeed {
  slug: string;
  name: string;
  icon: string;
  image_url: string;
  display_order: number;
}

export interface DemoTerritoryAnchor {
  city: string;
  department: string;
  neighborhood: string;
  territory_type: string;
  lat: number;
  lng: number;
}

export interface DemoSeedSummary {
  seeded: boolean;
  disciplines: number;
  venues: number;
  courts: number;
  openMatches: number;
  tournaments: number;
  reservations: number;
}

export interface BootstrapPointResult {
  venue: Venue;
  court: Court;
  discipline: Discipline;
  openMatch: OpenMatch;
  tournament: Tournament;
  reservation: Reservation;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const PROJECT_DISCIPLINES: DemoDisciplineSeed[] = [
  {
    slug: 'padel',
    name: 'Pádel',
    icon: '🏓',
    image_url: 'assets/images/tournament-padel.png',
    display_order: 1,
  },
  {
    slug: 'futbol',
    name: 'Fútbol',
    icon: '⚽',
    image_url: 'assets/images/tournament-futbol.png',
    display_order: 2,
  },
  {
    slug: 'tenis',
    name: 'Tenis',
    icon: '🎾',
    image_url: 'assets/images/tournament-tenis.png',
    display_order: 3,
  },
  {
    slug: 'voleibol',
    name: 'Voleibol',
    icon: '🏐',
    image_url: 'assets/images/match-voleibol.png',
    display_order: 4,
  },
  {
    slug: 'beach-volley',
    name: 'Vóley Playa',
    icon: '🏖️',
    image_url: 'assets/images/discipline-beach-volley.png',
    display_order: 5,
  },
  {
    slug: 'squash',
    name: 'Squash',
    icon: '🏸',
    image_url: 'assets/images/discipline-squash.png',
    display_order: 6,
  },
  {
    slug: 'pingpong',
    name: 'Ping Pong',
    icon: '🏓',
    image_url: 'assets/images/discipline-pingpong.png',
    display_order: 7,
  },
  {
    slug: 'golf',
    name: 'Golf',
    icon: '⛳',
    image_url: 'assets/images/discipline-golf.png',
    display_order: 8,
  },
  {
    slug: 'yoga',
    name: 'Yoga',
    icon: '🧘',
    image_url: 'assets/images/discipline-yoga.png',
    display_order: 9,
  },
  {
    slug: 'bolirana',
    name: 'Bolirana',
    icon: '🎯',
    image_url: 'assets/images/discipline-bolirana.png',
    display_order: 10,
  },
];

export const COLOMBIA_TERRITORY_ANCHORS: DemoTerritoryAnchor[] = [
  {
    city: 'Bogotá',
    department: 'Cundinamarca',
    neighborhood: 'Zona T',
    territory_type: 'ciudad',
    lat: 4.667,
    lng: -74.054,
  },
  {
    city: 'Chía',
    department: 'Cundinamarca',
    neighborhood: 'Vereda La Balsa',
    territory_type: 'vereda',
    lat: 4.854,
    lng: -74.063,
  },
  {
    city: 'Cajicá',
    department: 'Cundinamarca',
    neighborhood: 'Vereda Canelón',
    territory_type: 'vereda',
    lat: 4.918,
    lng: -74.027,
  },
  {
    city: 'Medellín',
    department: 'Antioquia',
    neighborhood: 'El Poblado',
    territory_type: 'ciudad',
    lat: 6.209,
    lng: -75.568,
  },
  {
    city: 'Barbosa',
    department: 'Antioquia',
    neighborhood: 'Vereda El Hatillo',
    territory_type: 'vereda',
    lat: 6.438,
    lng: -75.331,
  },
  {
    city: 'Rionegro',
    department: 'Antioquia',
    neighborhood: 'San Antonio de Pereira',
    territory_type: 'municipio',
    lat: 6.155,
    lng: -75.374,
  },
  {
    city: 'Medellín',
    department: 'Antioquia',
    neighborhood: 'Corregimiento Santa Elena',
    territory_type: 'corregimiento',
    lat: 6.21,
    lng: -75.498,
  },
  {
    city: 'Tunja',
    department: 'Boyacá',
    neighborhood: 'Maldonado',
    territory_type: 'ciudad',
    lat: 5.535,
    lng: -73.368,
  },
  {
    city: 'Villa de Leyva',
    department: 'Boyacá',
    neighborhood: 'Vereda Llano Blanco',
    territory_type: 'vereda',
    lat: 5.636,
    lng: -73.524,
  },
  {
    city: 'Cali',
    department: 'Valle del Cauca',
    neighborhood: 'Ciudad Jardín',
    territory_type: 'ciudad',
    lat: 3.362,
    lng: -76.533,
  },
  {
    city: 'Jamundí',
    department: 'Valle del Cauca',
    neighborhood: 'Alfaguara',
    territory_type: 'municipio',
    lat: 3.261,
    lng: -76.544,
  },
  {
    city: 'Barranquilla',
    department: 'Atlántico',
    neighborhood: 'Alto Prado',
    territory_type: 'ciudad',
    lat: 11.004,
    lng: -74.807,
  },
];

export const BACKGROUND_TOURNAMENT_INTERVALS_MINUTES = [
  5, 15, 30, 120,
] as const;

export const DEMO_SEED_DEFAULT_CENTERS = 6;
export const DEMO_SEED_MAX_BATCH_CENTERS = 6;
export const DEMO_SEED_MAX_TOTAL_MOCK_VENUES = 18;
export const DEMO_SEED_MAX_BACKGROUND_TOURNAMENTS = 24;

export interface DefaultAdminAccountSeed {
  fullName: string;
  email: string;
  password: string;
}

export const DEFAULT_ADMIN_ACCOUNTS: readonly DefaultAdminAccountSeed[] = [
  {
    fullName: 'Admin Principal CanchApp',
    email: 'admin1@canchapp.co',
    password: 'AdminCanch2026',
  },
  {
    fullName: 'Admin Operaciones CanchApp',
    email: 'admin2@canchapp.co',
    password: 'OperCanch2026',
  },
  {
    fullName: 'Admin Torneos CanchApp',
    email: 'admin3@canchapp.co',
    password: 'TorneoCanch2026',
  },
] as const;

const SKILL_LEVELS: OpenMatchSkillLevel[] = [
  'Recreativo',
  'Intermedio',
  'Avanzado',
];

const VENUE_PREFIXES = [
  'Complejo Deportivo',
  'Club Atlético',
  'Arena Sport',
  'Centro Recreativo',
  'Parque Deportivo',
];

@Injectable()
export class DemoSeedService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(DemoSeedService.name);
  private backgroundTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Discipline)
    private readonly disciplineRepository: Repository<Discipline>,
    @InjectRepository(Venue)
    private readonly venueRepository: Repository<Venue>,
    @InjectRepository(Court)
    private readonly courtRepository: Repository<Court>,
    @InjectRepository(OpenMatch)
    private readonly openMatchRepository: Repository<OpenMatch>,
    @InjectRepository(Tournament)
    private readonly tournamentRepository: Repository<Tournament>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.ensureDefaultAdmins();
      await this.seedDemoCatalog({ forceMore: false });
    } catch {
      // Evita bloquear arranque si Postgres aún está iniciando
    }
    if (!process.env['VITEST'] && process.env['NODE_ENV'] !== 'test') {
      this.scheduleNextTournamentSimulation();
    }
  }

  onModuleDestroy(): void {
    if (this.backgroundTimer) {
      clearTimeout(this.backgroundTimer);
      this.backgroundTimer = null;
    }
  }

  pickRandomIntervalMinutes(): number {
    return faker.helpers.arrayElement([
      ...BACKGROUND_TOURNAMENT_INTERVALS_MINUTES,
    ]);
  }

  scheduleNextTournamentSimulation(): number {
    if (this.backgroundTimer) {
      clearTimeout(this.backgroundTimer);
      this.backgroundTimer = null;
    }

    const intervalMinutes = this.pickRandomIntervalMinutes();
    this.backgroundTimer = setTimeout(() => {
      void this.executeScheduledTournamentTick();
    }, intervalMinutes * 60_000);

    if (typeof this.backgroundTimer.unref === 'function') {
      this.backgroundTimer.unref();
    }

    return intervalMinutes;
  }

  private async executeScheduledTournamentTick(): Promise<void> {
    await this.runBackgroundTournamentSimulation();
    this.scheduleNextTournamentSimulation();
  }

  async runBackgroundTournamentSimulation(): Promise<Tournament | null> {
    try {
      const existingTournaments = await this.tournamentRepository.count();
      if (existingTournaments >= DEMO_SEED_MAX_BACKGROUND_TOURNAMENTS) {
        return null;
      }

      const disciplines = await this.ensureDisciplines();
      const organizer = await this.ensureOrganizerUser();
      const venues = await this.venueRepository.find({ take: 20 });

      const discipline = faker.helpers.arrayElement(disciplines);
      const venue =
        venues.length > 0 ? faker.helpers.arrayElement(venues) : null;

      if (!venue) {
        const anchor = faker.helpers.arrayElement(COLOMBIA_TERRITORY_ANCHORS);
        const jitterLat = Number(
          (
            anchor.lat + faker.number.float({ min: -0.015, max: 0.015 })
          ).toFixed(6),
        );
        const jitterLng = Number(
          (
            anchor.lng + faker.number.float({ min: -0.015, max: 0.015 })
          ).toFixed(6),
        );
        const bundle = await this.createBundleAtCoordinates(
          organizer.id,
          discipline,
          anchor,
          jitterLat,
          jitterLng,
          1,
        );
        return bundle?.tournament ?? null;
      }

      const tournamentDate = new Date();
      tournamentDate.setDate(
        tournamentDate.getDate() + faker.number.int({ min: 7, max: 45 }),
      );
      const maxSlots = faker.helpers.arrayElement([8, 16, 24, 32]);
      const slotsRemaining = faker.number.int({ min: 2, max: maxSlots });
      const tag = faker.string.alphanumeric({ length: 4, casing: 'upper' });

      return await this.tournamentRepository.save(
        this.tournamentRepository.create({
          created_by_admin_id: organizer.id,
          venue_id: venue.id,
          discipline_id: discipline.id,
          name: `Copa ${venue.city} ${discipline.name} ${tag}`.slice(0, 118),
          event_date: tournamentDate.toISOString().slice(0, 10),
          prize_cop: faker.number.int({ min: 8, max: 60 }) * 100000,
          max_slots: maxSlots,
          slots_remaining: slotsRemaining,
          status: 'Abierto',
          image_url: discipline.image_url,
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Error en simulación automática de torneos: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  }

  async ensureDisciplines(): Promise<Discipline[]> {
    const existing = await this.disciplineRepository.find({
      order: { display_order: 'ASC' },
    });
    const bySlug = new Map(existing.map((d) => [d.slug, d]));

    for (const item of PROJECT_DISCIPLINES) {
      if (!bySlug.has(item.slug)) {
        const saved = await this.disciplineRepository.save(
          this.disciplineRepository.create({
            slug: item.slug,
            name: item.name,
            icon: item.icon,
            image_url: item.image_url,
            display_order: item.display_order,
            is_active: true,
          }),
        );
        bySlug.set(saved.slug, saved);
      }
    }

    return Array.from(bySlug.values()).sort(
      (a, b) => a.display_order - b.display_order,
    );
  }

  async ensureOrganizerUser(preferredUserId?: string): Promise<User> {
    if (preferredUserId && UUID_REGEX.test(preferredUserId)) {
      const preferred = await this.userRepository.findOneBy({
        id: preferredUserId,
      });
      if (preferred) return preferred;
    }

    const admin = await this.userRepository.findOne({
      where: { role: 'admin' },
      order: { created_at: 'ASC' },
    });
    if (admin) return admin;

    const anyUser = await this.userRepository.findOne({
      where: {},
      order: { created_at: 'ASC' },
    });
    if (anyUser) return anyUser;

    return this.userRepository.save(
      this.userRepository.create({
        full_name: 'Organizador CanchApp',
        email: 'organizador@canchapp.co',
        password_hash: null,
        role: 'admin',
        auth_provider: 'email',
      }),
    );
  }

  async ensureDefaultAdmins(): Promise<User[]> {
    const admins: User[] = [];
    for (const account of DEFAULT_ADMIN_ACCOUNTS) {
      const existing = await this.userRepository.findOneBy({
        email: account.email,
      });
      if (!existing) {
        const password_hash = await bcrypt.hash(account.password, 10);
        const created = await this.userRepository.save(
          this.userRepository.create({
            full_name: account.fullName,
            email: account.email,
            password_hash,
            role: 'admin',
            auth_provider: 'email',
          }),
        );
        admins.push(created);
        continue;
      }

      if (existing.role !== 'admin' || !existing.password_hash) {
        existing.role = 'admin';
        if (!existing.password_hash) {
          existing.password_hash = await bcrypt.hash(account.password, 10);
        }
        admins.push(await this.userRepository.save(existing));
      } else {
        admins.push(existing);
      }
    }
    return admins;
  }

  async seedDemoCatalog(options?: SeedCatalogDto): Promise<DemoSeedSummary> {
    await this.ensureDefaultAdmins();
    const disciplines = await this.ensureDisciplines();
    const forceMore = Boolean(options?.forceMore);

    if (!forceMore) {
      const [venuesCount, matchesCount, tournamentsCount] = await Promise.all([
        this.venueRepository.count(),
        this.openMatchRepository.count(),
        this.tournamentRepository.count(),
      ]);
      if (venuesCount > 0 && matchesCount > 0 && tournamentsCount > 0) {
        const [courtsCount, reservationsCount] = await Promise.all([
          this.courtRepository.count(),
          this.reservationRepository.count(),
        ]);
        return {
          seeded: false,
          disciplines: disciplines.length,
          venues: venuesCount,
          courts: courtsCount,
          openMatches: matchesCount,
          tournaments: tournamentsCount,
          reservations: reservationsCount,
        };
      }
    }

    const existingVenues = forceMore ? await this.venueRepository.count() : 0;
    if (forceMore && existingVenues >= DEMO_SEED_MAX_TOTAL_MOCK_VENUES) {
      const [
        courtsCount,
        matchesCount,
        tournamentsCount,
        reservationsCount,
      ] = await Promise.all([
        this.courtRepository.count(),
        this.openMatchRepository.count(),
        this.tournamentRepository.count(),
        this.reservationRepository.count(),
      ]);
      return {
        seeded: false,
        disciplines: disciplines.length,
        venues: existingVenues,
        courts: courtsCount,
        openMatches: matchesCount,
        tournaments: tournamentsCount,
        reservations: reservationsCount,
      };
    }

    const organizer = await this.ensureOrganizerUser();
    const requestedCount = Math.max(
      1,
      Math.min(
        DEMO_SEED_MAX_BATCH_CENTERS,
        options?.centersCount ?? DEMO_SEED_DEFAULT_CENTERS,
      ),
    );
    const totalCenters = forceMore
      ? Math.min(
          requestedCount,
          Math.max(0, DEMO_SEED_MAX_TOTAL_MOCK_VENUES - existingVenues),
        )
      : Math.min(requestedCount, disciplines.length);

    let createdVenues = 0;
    let createdCourts = 0;
    let createdMatches = 0;
    let createdTournaments = 0;
    let createdReservations = 0;

    for (let i = 0; i < totalCenters; i++) {
      const discipline = disciplines[i % disciplines.length];
      const anchor =
        COLOMBIA_TERRITORY_ANCHORS[i % COLOMBIA_TERRITORY_ANCHORS.length];
      const jitterLat = Number(
        (anchor.lat + faker.number.float({ min: -0.018, max: 0.018 })).toFixed(
          6,
        ),
      );
      const jitterLng = Number(
        (anchor.lng + faker.number.float({ min: -0.018, max: 0.018 })).toFixed(
          6,
        ),
      );

      const bundle = await this.createBundleAtCoordinates(
        organizer.id,
        discipline,
        anchor,
        jitterLat,
        jitterLng,
        i + 1,
      );

      if (bundle) {
        createdVenues += 1;
        createdCourts += 1;
        createdMatches += 1;
        createdTournaments += 1;
        createdReservations += 1;
      }
    }

    return {
      seeded: true,
      disciplines: disciplines.length,
      venues: createdVenues,
      courts: createdCourts,
      openMatches: createdMatches,
      tournaments: createdTournaments,
      reservations: createdReservations,
    };
  }

  async bootstrapPoint(dto: BootstrapPointDto): Promise<BootstrapPointResult> {
    const lat = Number(dto.lat);
    const lng = Number(dto.lng);
    if (
      Number.isNaN(lat) ||
      lat < -90 ||
      lat > 90 ||
      Number.isNaN(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      throw new BadRequestException(
        'Las coordenadas del mapa están fuera de rango (-90..90, -180..180)',
      );
    }

    const disciplines = await this.ensureDisciplines();
    const organizer = await this.ensureOrganizerUser(dto.user_id);

    const matchedDiscipline = dto.discipline_slug
      ? disciplines.find((d) => d.slug === dto.discipline_slug)
      : undefined;
    const discipline =
      matchedDiscipline ?? faker.helpers.arrayElement(disciplines);

    const nearest = this.findNearestAnchor(lat, lng);
    const resolvedAnchor: DemoTerritoryAnchor = {
      city: dto.city?.trim() || nearest.city,
      department: nearest.department,
      neighborhood: dto.neighborhood?.trim() || nearest.neighborhood,
      territory_type: dto.territory_type?.trim() || nearest.territory_type,
      lat,
      lng,
    };

    return this.createBundleAtCoordinates(
      organizer.id,
      discipline,
      resolvedAnchor,
      Number(lat.toFixed(6)),
      Number(lng.toFixed(6)),
      faker.number.int({ min: 1, max: 999 }),
    );
  }

  private async createBundleAtCoordinates(
    organizerId: string,
    discipline: Discipline,
    anchor: DemoTerritoryAnchor,
    lat: number,
    lng: number,
    seedIndex: number,
  ): Promise<BootstrapPointResult> {
    const tag = faker.string.alphanumeric(4).toUpperCase();
    const prefix = faker.helpers.arrayElement(VENUE_PREFIXES);
    const venueName = `${prefix} ${anchor.neighborhood} ${discipline.name} #${tag}`;

    const venue = await this.venueRepository.save(
      this.venueRepository.create({
        admin_user_id: organizerId,
        name: venueName.slice(0, 118),
        neighborhood: anchor.neighborhood,
        city: anchor.city,
        department: anchor.department,
        territory_type: anchor.territory_type,
        address: `${faker.location.streetAddress()} · ${anchor.neighborhood}`,
        latitude: lat,
        longitude: lng,
        is_mock_data: true,
      }),
    );

    const hourlyRate = faker.number.int({ min: 11, max: 32 }) * 5000;
    const court = await this.courtRepository.save(
      this.courtRepository.create({
        venue_id: venue.id,
        discipline_id: discipline.id,
        name: `Cancha ${discipline.name} ${faker.number.int({ min: 1, max: 6 })}`,
        open_time: '06:00',
        close_time: '23:00',
        hourly_rate_cop: hourlyRate,
        is_active: true,
      }),
    );

    const matchStartsAt = new Date();
    matchStartsAt.setDate(
      matchStartsAt.getDate() + faker.number.int({ min: 1, max: 7 }),
    );
    matchStartsAt.setHours(faker.number.int({ min: 15, max: 21 }), 0, 0, 0);

    const maxPlayers = faker.helpers.arrayElement([4, 6, 8, 10, 12]);
    const slotsRemaining = faker.number.int({ min: 1, max: maxPlayers - 1 });
    const openMatch = await this.openMatchRepository.save(
      this.openMatchRepository.create({
        creator_user_id: organizerId,
        court_id: court.id,
        discipline_id: discipline.id,
        starts_at: matchStartsAt,
        skill_level: faker.helpers.arrayElement(SKILL_LEVELS),
        max_players: maxPlayers,
        slots_remaining: slotsRemaining,
        status: 'Abierto',
        image_url: discipline.image_url,
      }),
    );

    const tournamentDate = new Date();
    tournamentDate.setDate(
      tournamentDate.getDate() + faker.number.int({ min: 7, max: 40 }),
    );
    const tournamentIso = tournamentDate.toISOString().slice(0, 10);
    const maxSlots = faker.helpers.arrayElement([8, 16, 24, 32]);
    const tourneySlots = faker.number.int({ min: 2, max: maxSlots });
    const tournament = await this.tournamentRepository.save(
      this.tournamentRepository.create({
        created_by_admin_id: organizerId,
        venue_id: venue.id,
        discipline_id: discipline.id,
        name: `Copa ${anchor.city} ${discipline.name} ${tag}`.slice(0, 118),
        event_date: tournamentIso,
        prize_cop: faker.number.int({ min: 8, max: 60 }) * 100000,
        max_slots: maxSlots,
        slots_remaining: tourneySlots,
        status: 'Abierto',
        image_url: discipline.image_url,
      }),
    );

    const bookingDateObj = new Date();
    bookingDateObj.setDate(
      bookingDateObj.getDate() + faker.number.int({ min: 1, max: 5 }),
    );
    const bookingDateIso = bookingDateObj.toISOString().slice(0, 10);
    const startHour = 8 + ((seedIndex * 2) % 12);
    const startHh = String(startHour).padStart(2, '0');
    const endHh = String(startHour + 1).padStart(2, '0');
    const isPaid = seedIndex % 2 === 0;
    const resCode = `RES-${faker.string.numeric(6)}`;

    const reservation = await this.reservationRepository.save(
      this.reservationRepository.create({
        code: resCode,
        user_id: organizerId,
        court_id: court.id,
        booking_date: bookingDateIso,
        start_time: `${startHh}:00`,
        end_time: `${endHh}:00`,
        total_cop: hourlyRate,
        status: isPaid ? 'Confirmada' : 'Pendiente de pago',
        cancelled_at: null,
      }),
    );

    await this.paymentRepository.save(
      this.paymentRepository.create({
        reservation_id: reservation.id,
        amount_cop: hourlyRate,
        status: isPaid ? 'Pagado' : 'Pendiente',
        method: isPaid ? 'PSE' : null,
        due_at: isPaid ? null : new Date(Date.now() + 2 * 60 * 60 * 1000),
        paid_at: isPaid ? new Date() : null,
        external_ref: isPaid ? `FAKER-${tag}` : null,
      }),
    );

    return {
      venue,
      court,
      discipline,
      openMatch,
      tournament,
      reservation,
    };
  }

  private findNearestAnchor(lat: number, lng: number): DemoTerritoryAnchor {
    let best = COLOMBIA_TERRITORY_ANCHORS[0];
    let bestDist = Infinity;
    for (const anchor of COLOMBIA_TERRITORY_ANCHORS) {
      const dist = Math.hypot(anchor.lat - lat, anchor.lng - lng);
      if (dist < bestDist) {
        bestDist = dist;
        best = anchor;
      }
    }
    return best;
  }
}
