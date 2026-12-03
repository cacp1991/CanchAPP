import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserRole } from './entities/user.entity';

export interface UserFilterOptions {
  role?: UserRole;
  email?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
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
    return this.userRepository.save(user);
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
    if (data.auth_provider !== undefined) patch.auth_provider = data.auth_provider;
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

    return { ...user, password_hash: null };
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
