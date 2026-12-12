import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Not, Repository } from 'typeorm';
import {
  buildPaginationFindOptions,
  PaginationQuery,
} from '../../common/utils/pagination.util';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { Reservation, ReservationStatus } from './entities/reservation.entity';

export interface ReservationFilterOptions extends PaginationQuery {
  userId?: string;
  courtId?: string;
  status?: ReservationStatus;
  bookingDate?: string;
}

const MIN_CANCEL_LEAD_MINUTES = 120;
const DEFAULT_APP_TIMEZONE = 'America/Bogota';

export function resolveAppTimezone(
  env: NodeJS.ProcessEnv = process.env,
): string {
  return env.APP_TIMEZONE?.trim() || env.TZ?.trim() || DEFAULT_APP_TIMEZONE;
}

export function getTodayIsoInTimezone(
  now: Date = new Date(),
  timeZone: string = resolveAppTimezone(),
): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Convierte una fecha `YYYY-MM-DD` y hora `HH:mm[:ss]` expresadas en `timeZone`
 * a su timestamp UTC en milisegundos.
 */
export function parseLocalDateTimeInTimezoneMs(
  bookingDate: string,
  startTime: string,
  timeZone: string = resolveAppTimezone(),
): number {
  const [year, month, day] = bookingDate.split('-').map(Number);
  const [hour = 0, minute = 0, second = 0] = startTime.split(':').map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcGuess));

  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const zonedAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  const offsetMs = zonedAsUtc - utcGuess;
  return utcGuess - offsetMs;
}

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
  ) {}

  findAll(filters?: ReservationFilterOptions): Promise<Reservation[]> {
    const where: FindOptionsWhere<Reservation> = {};
    if (filters?.userId) where.user_id = filters.userId;
    if (filters?.courtId) where.court_id = filters.courtId;
    if (filters?.status) where.status = filters.status;
    if (filters?.bookingDate) where.booking_date = filters.bookingDate;
    return this.reservationRepository.find({
      where,
      order: { booking_date: 'DESC', start_time: 'ASC' },
      ...buildPaginationFindOptions(filters),
    });
  }

  async findOne(id: string): Promise<Reservation> {
    const reservation = await this.reservationRepository.findOneBy({ id });
    if (!reservation) {
      throw new NotFoundException(`Reserva con id ${id} no encontrada`);
    }
    return reservation;
  }

  async create(data: CreateReservationDto): Promise<Reservation> {
    if (Number(data.total_cop) <= 0) {
      throw new BadRequestException('El valor total debe ser mayor a cero');
    }
    if (data.start_time >= data.end_time) {
      throw new BadRequestException(
        'La hora de inicio debe ser menor que la hora de fin',
      );
    }

    const todayIso = getTodayIsoInTimezone(new Date());
    if (data.booking_date < todayIso) {
      throw new BadRequestException(
        'No se permiten reservas en fechas pasadas',
      );
    }

    const collision = await this.reservationRepository.findOne({
      where: {
        court_id: data.court_id,
        booking_date: data.booking_date,
        start_time: data.start_time,
        status: Not('Cancelada'),
      },
    });
    if (collision) {
      throw new ConflictException(
        'La franja horaria seleccionada ya está reservada en esta cancha',
      );
    }

    const code =
      data.code?.trim() || `RES-${Math.floor(100000 + Math.random() * 900000)}`;

    const reservation = this.reservationRepository.create({
      ...data,
      code,
      status: data.status ?? 'Pendiente de pago',
      cancelled_at: null,
    });
    return this.reservationRepository.save(reservation);
  }

  async update(id: string, data: UpdateReservationDto): Promise<Reservation> {
    const existing = await this.findOne(id);
    const nextStart = data.start_time ?? existing.start_time;
    const nextEnd = data.end_time ?? existing.end_time;
    if (nextStart >= nextEnd) {
      throw new BadRequestException(
        'La hora de inicio debe ser menor que la hora de fin',
      );
    }
    if (data.total_cop !== undefined && Number(data.total_cop) <= 0) {
      throw new BadRequestException('El valor total debe ser mayor a cero');
    }

    const merged = this.reservationRepository.merge(existing, data);
    return this.reservationRepository.save(merged);
  }

  async cancel(id: string): Promise<Reservation> {
    const reservation = await this.findOne(id);
    if (reservation.status === 'Cancelada') {
      throw new BadRequestException('La reserva ya fue cancelada');
    }

    const startAtMs = parseLocalDateTimeInTimezoneMs(
      reservation.booking_date,
      reservation.start_time,
    );
    const minutesUntilStart = (startAtMs - Date.now()) / 60000;
    if (minutesUntilStart < MIN_CANCEL_LEAD_MINUTES) {
      throw new BadRequestException(
        'Solo se puede cancelar con al menos 120 minutos de antelación',
      );
    }

    reservation.status = 'Cancelada';
    reservation.cancelled_at = new Date();
    return this.reservationRepository.save(reservation);
  }

  async remove(id: string): Promise<void> {
    const result = await this.reservationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Reserva con id ${id} no encontrada`);
    }
  }
}
