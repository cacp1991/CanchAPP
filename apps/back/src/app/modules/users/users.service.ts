import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { FindOptionsWhere, Repository } from 'typeorm';
import {
  GoogleOAuthPublicConfig,
  GoogleOAuthService,
} from '../../integrations/google-oauth/google-oauth.service';
import {
  SmtpService,
  SmtpStatusSnapshot,
} from '../../integrations/smtp/smtp.service';
import { CreateUserDto } from './dto/create-user.dto';
import { GoogleOAuthLoginDto } from './dto/google-oauth-login.dto';
import { LoginUserDto } from './dto/login-user.dto';
import {
  EmailCodePurpose,
  RequestGoogleCodeDto,
} from './dto/request-google-code.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { VerifyGoogleCodeDto } from './dto/verify-google-code.dto';
import { User, UserRole } from './entities/user.entity';

export interface UserFilterOptions {
  role?: UserRole;
  email?: string;
}

export interface GoogleCodeRequestResult {
  sent: boolean;
  email: string;
  expiresInMinutes: number;
  message: string;
  devCode?: string;
}

export interface GoogleCodeVerifyResult {
  user: User;
  isNewUser: boolean;
}

export interface GoogleOAuthProfileResult {
  sub: string;
  email: string;
  fullName: string;
}

interface GoogleOtpChallenge {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  fullName?: string;
  purpose?: EmailCodePurpose;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOGLE_CODE_REGEX = /^\d{6}$/;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const GOOGLE_CODE_TTL_MS = 10 * 60 * 1000;
const GOOGLE_CODE_TTL_MINUTES = 10;
const MAX_GOOGLE_CODE_ATTEMPTS = 5;

@Injectable()
export class UsersService {
  private readonly googleChallenges = new Map<string, GoogleOtpChallenge>();

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @Optional()
    private readonly smtpService?: SmtpService,
    @Optional()
    private readonly googleOAuthService?: GoogleOAuthService,
  ) {}

  findAll(filters?: UserFilterOptions): Promise<User[]> {
    const where: FindOptionsWhere<User> = {};
    if (filters?.role) {
      where.role = filters.role;
    }
    if (filters?.email) {
      where.email = filters.email.trim().toLowerCase();
    }
    return this.userRepository.find({
      where,
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    return user;
  }

  async create(data: CreateUserDto): Promise<User> {
    const trimmedName = (data.full_name ?? '').trim();
    if (trimmedName.length < 3 || trimmedName.length > 60) {
      throw new BadRequestException(
        'El nombre completo debe tener entre 3 y 60 caracteres',
      );
    }

    const normalizedEmail = (data.email ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new BadRequestException('El correo electrónico no es válido');
    }

    const existingEmail = await this.userRepository.findOneBy({
      email: normalizedEmail,
    });
    if (existingEmail) {
      throw new ConflictException(
        `Ya existe un usuario registrado con el correo ${normalizedEmail}`,
      );
    }

    if (data.google_sub) {
      const existingGoogle = await this.userRepository.findOneBy({
        google_sub: data.google_sub,
      });
      if (existingGoogle) {
        throw new ConflictException(
          'La cuenta de Google ya se encuentra asociada a otro usuario',
        );
      }
    }

    let passwordHash = data.password_hash ?? null;
    if (data.password) {
      passwordHash = await bcrypt.hash(data.password, 10);
    }

    const user = this.userRepository.create({
      full_name: trimmedName,
      email: normalizedEmail,
      password_hash: passwordHash,
      role: data.role ?? 'deportista',
      auth_provider: data.auth_provider ?? 'email',
      google_sub: data.google_sub ?? null,
      failed_login_attempts: 0,
      locked_until: null,
    });
    const saved = await this.userRepository.save(user);
    void this.smtpService?.sendWelcomeEmail(
      saved.email,
      saved.full_name,
      saved.auth_provider,
    );
    return saved;
  }

  async update(id: string, data: UpdateUserDto): Promise<User> {
    const existing = await this.findOne(id);
    const patch: Partial<User> = {};

    if (data.full_name !== undefined) {
      const trimmed = data.full_name.trim();
      if (trimmed.length < 3 || trimmed.length > 60) {
        throw new BadRequestException(
          'El nombre completo debe tener entre 3 y 60 caracteres',
        );
      }
      patch.full_name = trimmed;
    }

    if (data.email !== undefined) {
      const normalizedEmail = data.email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        throw new BadRequestException('El correo electrónico no es válido');
      }
      if (normalizedEmail !== existing.email) {
        const duplicated = await this.userRepository.findOneBy({
          email: normalizedEmail,
        });
        if (duplicated) {
          throw new ConflictException(
            `Ya existe un usuario registrado con el correo ${normalizedEmail}`,
          );
        }
      }
      patch.email = normalizedEmail;
    }

    if (data.password !== undefined) {
      patch.password_hash = await bcrypt.hash(data.password, 10);
    } else if (data.password_hash !== undefined) {
      patch.password_hash = data.password_hash;
    }

    if (data.role !== undefined) patch.role = data.role;
    if (data.auth_provider !== undefined)
      patch.auth_provider = data.auth_provider;
    if (data.google_sub !== undefined) patch.google_sub = data.google_sub;
    if (data.failed_login_attempts !== undefined) {
      patch.failed_login_attempts = data.failed_login_attempts;
    }
    if (data.locked_until !== undefined) patch.locked_until = data.locked_until;

    const merged = this.userRepository.merge(existing, patch);
    return this.userRepository.save(merged);
  }

  async login(data: LoginUserDto): Promise<User> {
    const normalizedEmail = (data.email ?? '').trim().toLowerCase();
    const user = await this.userRepository.findOneBy({
      email: normalizedEmail,
    });
    if (!user) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    if (
      user.locked_until &&
      new Date(user.locked_until).getTime() > Date.now()
    ) {
      throw new ForbiddenException(
        'Acceso temporalmente bloqueado por múltiples intentos fallidos (CA-02.5)',
      );
    }

    const passwordMatches =
      Boolean(user.password_hash) &&
      (await bcrypt.compare(data.password ?? '', user.password_hash ?? ''));

    if (!passwordMatches) {
      const updated = await this.recordFailedLogin(user.id);
      if (updated.failed_login_attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
        throw new ForbiddenException(
          'Acceso temporalmente bloqueado durante 15 minutos tras 5 intentos fallidos (CA-02.5)',
        );
      }
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    if (user.failed_login_attempts > 0 || user.locked_until !== null) {
      user.failed_login_attempts = 0;
      user.locked_until = null;
      await this.userRepository.save(user);
    }

    void this.smtpService?.sendLoginAlertEmail(
      user.email,
      user.full_name,
      'email',
    );

    return { ...user, password_hash: null };
  }

  getSmtpStatus(): SmtpStatusSnapshot {
    return (
      this.smtpService?.getStatus() ?? {
        configured: false,
        host: '',
        port: 587,
      }
    );
  }

  async requestGoogleCode(
    data: RequestGoogleCodeDto,
  ): Promise<GoogleCodeRequestResult> {
    const normalizedEmail = (data.email ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new BadRequestException('El correo electrónico no es válido');
    }

    if (!this.smtpService) {
      throw new ServiceUnavailableException('Servicio SMTP no disponible');
    }

    if (data.purpose === 'login') {
      const existing = await this.userRepository.findOneBy({
        email: normalizedEmail,
      });
      if (!existing) {
        throw new NotFoundException('Debes registrarte primero');
      }
    } else if (data.purpose === 'register') {
      const existing = await this.userRepository.findOneBy({
        email: normalizedEmail,
      });
      if (existing) {
        throw new ConflictException(
          'Este correo ya está registrado. Inicia sesión o recupera tu contraseña',
        );
      }
    }

    const code = randomInt(100000, 1000000).toString();
    const codeHash = this.hashGoogleCode(normalizedEmail, code);

    const delivery = await this.smtpService.sendGoogleVerificationCode(
      normalizedEmail,
      code,
      GOOGLE_CODE_TTL_MINUTES,
    );

    this.googleChallenges.set(normalizedEmail, {
      codeHash,
      expiresAt: Date.now() + GOOGLE_CODE_TTL_MS,
      attempts: 0,
      fullName: data.full_name?.trim() || undefined,
      purpose: data.purpose,
    });

    return {
      sent: true,
      email: normalizedEmail,
      expiresInMinutes: GOOGLE_CODE_TTL_MINUTES,
      message: delivery?.devCode
        ? `Modo desarrollo (SMTP bloqueado en red local). Usa este código de verificación: ${delivery.devCode}`
        : `Código de verificación enviado a ${normalizedEmail}`,
      ...(delivery?.devCode ? { devCode: delivery.devCode } : {}),
    };
  }

  async verifyGoogleCode(
    data: VerifyGoogleCodeDto,
  ): Promise<GoogleCodeVerifyResult> {
    const normalizedEmail = (data.email ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new BadRequestException('El correo electrónico no es válido');
    }

    const normalizedCode = (data.code ?? '').trim();
    if (!GOOGLE_CODE_REGEX.test(normalizedCode)) {
      throw new BadRequestException(
        'El código de verificación debe tener 6 dígitos numéricos',
      );
    }

    const challenge = this.googleChallenges.get(normalizedEmail);
    if (!challenge) {
      throw new UnauthorizedException(
        'No hay un código activo para este correo. Solicita uno nuevo.',
      );
    }

    if (Date.now() > challenge.expiresAt) {
      this.googleChallenges.delete(normalizedEmail);
      throw new UnauthorizedException(
        'El código expiró. Solicita un nuevo código.',
      );
    }

    const expectedHash = Buffer.from(challenge.codeHash, 'hex');
    const actualHash = Buffer.from(
      this.hashGoogleCode(normalizedEmail, normalizedCode),
      'hex',
    );
    const matches =
      expectedHash.length === actualHash.length &&
      timingSafeEqual(expectedHash, actualHash);

    if (!matches) {
      challenge.attempts += 1;
      if (challenge.attempts >= MAX_GOOGLE_CODE_ATTEMPTS) {
        this.googleChallenges.delete(normalizedEmail);
        throw new ForbiddenException(
          'Superaste el máximo de intentos para este código. Solicita uno nuevo.',
        );
      }
      throw new UnauthorizedException('Código de verificación incorrecto.');
    }

    const effectivePurpose = data.purpose ?? challenge.purpose;
    this.googleChallenges.delete(normalizedEmail);

    const existing = await this.userRepository.findOneBy({
      email: normalizedEmail,
    });

    if (effectivePurpose === 'login') {
      if (!existing) {
        throw new NotFoundException('Debes registrarte primero');
      }
      void this.smtpService?.sendLoginAlertEmail(
        existing.email,
        existing.full_name,
        'google',
      );
      return {
        user: { ...existing, password_hash: null },
        isNewUser: false,
      };
    }

    if (effectivePurpose === 'register') {
      if (existing) {
        throw new ConflictException(
          'Este correo ya está registrado. Inicia sesión o recupera tu contraseña',
        );
      }
      const fullName = this.buildSafeFullName(
        data.full_name?.trim() || challenge.fullName?.trim(),
        normalizedEmail,
      );
      const hasPassword = Boolean(data.password?.trim());
      const created = await this.create({
        full_name: fullName,
        email: normalizedEmail,
        ...(hasPassword ? { password: data.password } : {}),
        auth_provider: hasPassword ? 'email' : 'google',
        google_sub:
          data.google_sub ??
          (hasPassword ? undefined : `google-${normalizedEmail}`),
        role: data.role ?? 'deportista',
      });
      return {
        user: { ...created, password_hash: null },
        isNewUser: true,
      };
    }

    if (existing) {
      void this.smtpService?.sendLoginAlertEmail(
        existing.email,
        existing.full_name,
        'google',
      );
      return {
        user: { ...existing, password_hash: null },
        isNewUser: false,
      };
    }

    const fullName = this.buildSafeFullName(
      data.full_name?.trim() || challenge.fullName?.trim(),
      normalizedEmail,
    );

    const created = await this.create({
      full_name: fullName,
      email: normalizedEmail,
      auth_provider: 'google',
      google_sub: `google-${normalizedEmail}`,
      role: 'deportista',
    });

    return {
      user: { ...created, password_hash: null },
      isNewUser: true,
    };
  }

  getGoogleOAuthConfig(): GoogleOAuthPublicConfig {
    return (
      this.googleOAuthService?.getPublicConfig() ?? {
        enabled: false,
        clientId: null,
      }
    );
  }

  async loginWithGoogleOAuth(
    data: GoogleOAuthLoginDto,
  ): Promise<GoogleCodeVerifyResult> {
    const credential = (data.credential ?? '').trim();
    if (!credential) {
      throw new BadRequestException(
        'El token de credencial de Google es obligatorio',
      );
    }

    if (!this.googleOAuthService) {
      throw new ServiceUnavailableException(
        'Servicio Google OAuth 2.0 no disponible',
      );
    }

    const verified = await this.googleOAuthService.verifyIdToken(credential);

    const existing =
      (await this.userRepository.findOneBy({ google_sub: verified.sub })) ??
      (await this.userRepository.findOneBy({ email: verified.email }));

    if (existing) {
      let updatedUser = existing;
      if (
        existing.google_sub !== verified.sub ||
        existing.failed_login_attempts > 0 ||
        existing.locked_until !== null
      ) {
        existing.google_sub = verified.sub;
        existing.failed_login_attempts = 0;
        existing.locked_until = null;
        updatedUser = await this.userRepository.save(existing);
      }

      void this.smtpService?.sendLoginAlertEmail(
        updatedUser.email,
        updatedUser.full_name,
        'google',
      );

      return {
        user: { ...updatedUser, password_hash: null },
        isNewUser: false,
      };
    }

    const fullName = this.buildSafeFullName(verified.fullName, verified.email);
    const created = await this.create({
      full_name: fullName,
      email: verified.email,
      auth_provider: 'google',
      google_sub: verified.sub,
      role: 'deportista',
    });

    return {
      user: { ...created, password_hash: null },
      isNewUser: true,
    };
  }

  async extractGoogleOAuthProfile(
    data: GoogleOAuthLoginDto,
  ): Promise<GoogleOAuthProfileResult> {
    const credential = (data.credential ?? '').trim();
    if (!credential) {
      throw new BadRequestException(
        'El token de credencial de Google es obligatorio',
      );
    }

    if (!this.googleOAuthService) {
      throw new ServiceUnavailableException(
        'Servicio Google OAuth 2.0 no disponible',
      );
    }

    const verified = await this.googleOAuthService.verifyIdToken(credential);
    const cleanedFromProfile = this.sanitizeLettersOnly(verified.fullName);
    const cleanedFallback = this.sanitizeLettersOnly(
      this.buildSafeFullName(undefined, verified.email),
    );

    const fullName =
      cleanedFromProfile.length >= 3
        ? cleanedFromProfile
        : cleanedFallback.length >= 3
          ? cleanedFallback
          : 'Deportista Google';

    return {
      sub: verified.sub,
      email: verified.email,
      fullName,
    };
  }

  private sanitizeLettersOnly(value?: string): string {
    return (value ?? '')
      .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
  }

  private buildSafeFullName(
    preferred: string | undefined,
    email: string,
  ): string {
    const rawName = (
      preferred?.trim() ||
      email
        .split('@')[0]
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .trim()
    ).slice(0, 60);

    return rawName.length >= 3
      ? rawName
      : `Deportista ${rawName || 'Google'}`.slice(0, 60);
  }

  private hashGoogleCode(email: string, code: string): string {
    return createHash('sha256').update(`${email}:${code}`).digest('hex');
  }

  async recordFailedLogin(id: string): Promise<User> {
    const user = await this.findOne(id);
    const nextAttempts = user.failed_login_attempts + 1;
    user.failed_login_attempts = nextAttempts;
    if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      user.locked_until = new Date(Date.now() + LOCKOUT_DURATION_MS);
    }
    return this.userRepository.save(user);
  }

  async resetLockout(id: string): Promise<User> {
    const user = await this.findOne(id);
    user.failed_login_attempts = 0;
    user.locked_until = null;
    return this.userRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const result = await this.userRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
  }
}
