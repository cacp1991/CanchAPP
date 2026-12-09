import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { SmtpService } from '../../integrations/smtp/smtp.service';
import { User } from '../users/entities/user.entity';
import { CreatePasswordResetTokenDto } from './dto/create-password-reset-token.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdatePasswordResetTokenDto } from './dto/update-password-reset-token.dto';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const TOKEN_TTL_MS = 30 * 60 * 1000;
const TOKEN_TTL_MINUTES = 30;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,16}$/;

export interface RequestResetLinkResult {
  sent: boolean;
  message: string;
}

export interface ValidateResetTokenResult {
  valid: boolean;
  reason?: 'missing' | 'invalid' | 'used' | 'expired';
}

export interface ResetPasswordResult {
  ok: boolean;
  message: string;
}

@Injectable()
export class PasswordResetTokensService {
  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly tokenRepository: Repository<PasswordResetToken>,
    @Optional()
    @InjectRepository(User)
    private readonly userRepository?: Repository<User>,
    @Optional()
    private readonly smtpService?: SmtpService,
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

  async create(data: CreatePasswordResetTokenDto): Promise<PasswordResetToken> {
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

  async requestResetLink(
    data: RequestPasswordResetDto,
  ): Promise<RequestResetLinkResult> {
    const normalizedEmail = (data.email ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new BadRequestException('El correo electrónico no es válido');
    }

    const neutralResponse: RequestResetLinkResult = {
      sent: true,
      message: 'Te enviamos un enlace para restablecer tu contraseña',
    };

    if (!this.userRepository) {
      return neutralResponse;
    }

    const user = await this.userRepository.findOneBy({
      email: normalizedEmail,
    });
    if (!user) {
      return neutralResponse;
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    const tokenEntity = this.tokenRepository.create({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
      used_at: null,
    });
    await this.tokenRepository.save(tokenEntity);

    const baseUrl = this.resolveFrontendBaseUrl(data.redirectBaseUrl);
    const resetUrl = `${baseUrl}/auth/recuperar?token=${encodeURIComponent(rawToken)}`;

    await this.smtpService?.sendPasswordResetLink(
      user.email,
      user.full_name,
      resetUrl,
      TOKEN_TTL_MINUTES,
    );

    return neutralResponse;
  }

  async validateRawToken(rawToken?: string): Promise<ValidateResetTokenResult> {
    const trimmed = (rawToken ?? '').trim();
    if (!trimmed) {
      return { valid: false, reason: 'missing' };
    }

    const token = await this.tokenRepository.findOneBy({
      token_hash: this.hashToken(trimmed),
    });
    if (!token) {
      return { valid: false, reason: 'invalid' };
    }
    if (token.used_at !== null) {
      return { valid: false, reason: 'used' };
    }
    if (new Date(token.expires_at).getTime() <= Date.now()) {
      return { valid: false, reason: 'expired' };
    }
    return { valid: true };
  }

  async resetPasswordWithToken(
    data: ResetPasswordDto,
  ): Promise<ResetPasswordResult> {
    const rawToken = (data.token ?? '').trim();
    if (!rawToken) {
      throw new BadRequestException('El token de recuperación es obligatorio');
    }

    const newPassword = data.newPassword ?? '';
    if (!PASSWORD_REGEX.test(newPassword)) {
      throw new BadRequestException(
        'La contraseña debe tener entre 8 y 16 caracteres alfanuméricos, con letras y números',
      );
    }

    const token = await this.tokenRepository.findOneBy({
      token_hash: this.hashToken(rawToken),
    });
    if (!token) {
      throw new BadRequestException('El enlace de recuperación no es válido');
    }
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

    if (!this.userRepository) {
      throw new NotFoundException('Repositorio de usuarios no disponible');
    }

    const user = await this.userRepository.findOneBy({ id: token.user_id });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    user.password_hash = await bcrypt.hash(newPassword, 10);
    user.failed_login_attempts = 0;
    user.locked_until = null;
    await this.userRepository.save(user);

    token.used_at = new Date();
    await this.tokenRepository.save(token);

    await this.smtpService?.sendPasswordResetConfirmationEmail(
      user.email,
      user.full_name,
    );

    return {
      ok: true,
      message: 'Contraseña actualizada correctamente',
    };
  }

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private resolveFrontendBaseUrl(redirectBaseUrl?: string): string {
    const candidate = (redirectBaseUrl ?? '').trim();
    if (/^https?:\/\/[^/\s]+/i.test(candidate)) {
      return candidate.replace(/\/+$/, '');
    }
    const envUrl =
      process.env.FRONTEND_URL ??
      process.env.CORS_ORIGINS?.split(',')[0] ??
      'http://localhost:4200';
    return envUrl.trim().replace(/\/+$/, '');
  }
}
