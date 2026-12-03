import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { CreateTournamentEnrollmentDto } from './dto/create-tournament-enrollment.dto';
import { UpdateTournamentEnrollmentDto } from './dto/update-tournament-enrollment.dto';
import { TournamentEnrollment } from './entities/tournament-enrollment.entity';

@Injectable()
export class TournamentEnrollmentsService {
  constructor(
    @InjectRepository(TournamentEnrollment)
    private readonly enrollmentRepository: Repository<TournamentEnrollment>,
    @InjectRepository(Tournament)
    private readonly tournamentRepository: Repository<Tournament>,
  ) {}

  findAll(
    tournamentId?: string,
    userId?: string,
  ): Promise<TournamentEnrollment[]> {
    const where: FindOptionsWhere<TournamentEnrollment> = {};
    if (tournamentId) where.tournament_id = tournamentId;
    if (userId) where.user_id = userId;
    return this.enrollmentRepository.find({
      where,
      order: { enrolled_at: 'ASC' },
    });
  }

  async findOne(
    tournamentId: string,
    userId: string,
  ): Promise<TournamentEnrollment> {
    const enrollment = await this.enrollmentRepository.findOneBy({
      tournament_id: tournamentId,
      user_id: userId,
    });
    if (!enrollment) {
      throw new NotFoundException(
        `Inscripción (${tournamentId}, ${userId}) no encontrada`,
      );
    }
    return enrollment;
  }

  async create(
    data: CreateTournamentEnrollmentDto,
  ): Promise<TournamentEnrollment> {
    const tournament = await this.tournamentRepository.findOneBy({
      id: data.tournament_id,
    });
    if (!tournament) {
      throw new NotFoundException(
        `Torneo con id ${data.tournament_id} no encontrado`,
      );
    }

    const existing = await this.enrollmentRepository.findOneBy({
      tournament_id: data.tournament_id,
      user_id: data.user_id,
    });
    if (existing) {
      throw new ConflictException(
        'El jugador ya está inscrito en este torneo (CA-14.3)',
      );
    }

    if (tournament.status !== 'Abierto' || tournament.slots_remaining <= 0) {
      throw new BadRequestException(
        'El torneo está cerrado o no tiene cupos disponibles (CA-14.4)',
      );
    }

    const enrollment = this.enrollmentRepository.create({
      tournament_id: data.tournament_id,
      user_id: data.user_id,
      team_name: data.team_name?.trim() || null,
    });
    const saved = await this.enrollmentRepository.save(enrollment);

    tournament.slots_remaining -= 1;
    if (tournament.slots_remaining === 0) {
      tournament.status = 'Cerrado';
    }
    await this.tournamentRepository.save(tournament);

    return saved;
  }

  async update(
    tournamentId: string,
    userId: string,
    data: UpdateTournamentEnrollmentDto,
  ): Promise<TournamentEnrollment> {
    const existing = await this.findOne(tournamentId, userId);
    const merged = this.enrollmentRepository.merge(existing, {
      team_name:
        data.team_name === undefined
          ? existing.team_name
          : data.team_name?.trim() || null,
    });
    return this.enrollmentRepository.save(merged);
  }

  async remove(tournamentId: string, userId: string): Promise<void> {
    const existing = await this.findOne(tournamentId, userId);
    await this.enrollmentRepository.delete({
      tournament_id: existing.tournament_id,
      user_id: existing.user_id,
    });

    const tournament = await this.tournamentRepository.findOneBy({
      id: tournamentId,
    });
    if (tournament && tournament.status !== 'Finalizado') {
      tournament.slots_remaining = Math.min(
        tournament.max_slots,
        tournament.slots_remaining + 1,
      );
      if (tournament.slots_remaining > 0 && tournament.status === 'Cerrado') {
        tournament.status = 'Abierto';
      }
      await this.tournamentRepository.save(tournament);
    }
  }
}
