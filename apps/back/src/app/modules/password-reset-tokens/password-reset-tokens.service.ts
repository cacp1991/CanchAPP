import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePasswordResetTokenDto } from './dto/create-password-reset-token.dto';
import { UpdatePasswordResetTokenDto } from './dto/update-password-reset-token.dto';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const TOKEN_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class PasswordResetTokensService {
  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly tokenRepository: Repository<PasswordResetToken>,
  ) {}

  findAll(userId?: string): Promise<PasswordResetToken[]> {
    if (userId) {
      return this.tokenRepository.find({
        where: { user_id: userId },
        order: { created_at: 'DESC' },
      });
    }
    return this.tokenRepository.find({ order: { created_at: 'DESC' } });
  }

  async findOne(id: string): Promise<PasswordResetToken> {
    const token = await this.tokenRepository.findOneBy({ id });
    if (!token) {
      throw new NotFoundException(
        `Token de recuperación con id ${id} no encontrado`,
      );
    }
    return token;
  }

  async create(
    data: CreatePasswordResetTokenDto,
  ): Promise<PasswordResetToken> {
    if (!data.token_hash?.trim()) {
      throw new BadRequestException('El token_hash es obligatorio');
    }

    const existing = await this.tokenRepository.findOneBy({
      token_hash: data.token_hash.trim(),
    });
    if (existing) {
      throw new ConflictException('El token_hash ya existe');
    }

    const expiresAt = data.expires_at
      ? new Date(data.expires_at)
      : new Date(Date.now() + TOKEN_TTL_MS);

    const token = this.tokenRepository.create({
      user_id: data.user_id,
      token_hash: data.token_hash.trim(),
      expires_at: expiresAt,
      used_at: null,
    });
    return this.tokenRepository.save(token);
  }

  async update(
    id: string,
    data: UpdatePasswordResetTokenDto,
  ): Promise<PasswordResetToken> {
    const existing = await this.findOne(id);
    const patch: Partial<PasswordResetToken> = {};
    if (data.expires_at !== undefined) {
      patch.expires_at = new Date(data.expires_at);
    }
    if (data.used_at !== undefined) {
      patch.used_at = data.used_at ? new Date(data.used_at) : null;
    }
    const merged = this.tokenRepository.merge(existing, patch);
    return this.tokenRepository.save(merged);
  }

  async consume(id: string): Promise<PasswordResetToken> {
    const token = await this.findOne(id);
    if (token.used_at !== null) {
      throw new BadRequestException(
        'El token de recuperación ya fue utilizado',
      );
    }
    if (new Date(token.expires_at).getTime() <= Date.now()) {
      throw new BadRequestException(
        'El token de recuperación ha expirado (TTL de 30 minutos)',
      );
    }
    token.used_at = new Date();
    return this.tokenRepository.save(token);
  }

  async remove(id: string): Promise<void> {
    const result = await this.tokenRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(
        `Token de recuperación con id ${id} no encontrado`,
      );
    }
  }
}
