import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/server';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { SmtpService } from '../../integrations/smtp/smtp.service';
import { WebAuthnService } from '../../integrations/webauthn/webauthn.service';
import { User } from '../users/entities/user.entity';
import { CreateUserBiometricDeviceDto } from './dto/create-user-biometric-device.dto';
import { RegisterBiometricPatternDto } from './dto/register-pattern.dto';
import { UpdateUserBiometricDeviceDto } from './dto/update-user-biometric-device.dto';
import { VerifyBiometricPatternDto } from './dto/verify-pattern.dto';
import { WebAuthnConfirmEmailDto } from './dto/webauthn-confirm-email.dto';
import { WebAuthnLoginFailDto } from './dto/webauthn-login-fail.dto';
import { WebAuthnLoginOptionsDto } from './dto/webauthn-login-options.dto';
import { WebAuthnLoginVerifyDto } from './dto/webauthn-login-verify.dto';
import { WebAuthnRegisterOptionsDto } from './dto/webauthn-register-options.dto';
import { WebAuthnRegisterVerifyDto } from './dto/webauthn-register-verify.dto';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';

export type BiometricCredentialStatus = 'pending_email' | 'active' | 'revoked';

interface BiometricCredentialMetadata {
  v: 1;
  publicKey: string;
  counter: number;
  transports: string[];
  deviceName: string;
  status: BiometricCredentialStatus;
}

interface PendingWebAuthnChallenge {
  challenge: string;
  userId: string;
  email: string;
  deviceName: string;
  expiresAt: number;
}

interface PendingActivationOtp {
  codeHash: string;
  deviceId: string;
  deviceName: string;
  expiresAt: number;
  attempts: number;
}

export interface WebAuthnRegisterOptionsResult {
  options: PublicKeyCredentialCreationOptionsJSON;
  user: {
    id: string;
    email: string;
    full_name: string;
  };
}

export interface WebAuthnRegisterVerifyResult {
  status: 'pending_email';
  deviceId: string;
  deviceName: string;
  email: string;
  expiresInMinutes: number;
  message: string;
  devCode?: string;
}

export interface WebAuthnConfirmEmailResult {
  activated: boolean;
  deviceId: string;
  deviceName: string;
  email: string;
  message: string;
}

export interface WebAuthnLoginOptionsResult {
  options: PublicKeyCredentialRequestOptionsJSON;
  deviceCount: number;
}

export interface WebAuthnLoginVerifyResult {
  user: User;
  device: {
    id: string;
    deviceName: string;
    lastVerifiedAt: Date;
  };
}

export interface WebAuthnFailureResult {
  failedAttempts: number;
  remainingAttempts: number;
  blocked: boolean;
}

export interface PatternRegisterResult {
  id: string;
  user_id: string;
  deviceName: string;
  dotsCount: number;
  enabled: boolean;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_CODE_REGEX = /^\d{6}$/;
const MAX_BIOMETRIC_ATTEMPTS = 3;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const ACTIVATION_OTP_TTL_MS = 10 * 60 * 1000;
const ACTIVATION_OTP_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

@Injectable()
export class UserBiometricDevicesService {
  private readonly registerChallenges = new Map<
    string,
    PendingWebAuthnChallenge
  >();
  private readonly authChallenges = new Map<string, PendingWebAuthnChallenge>();
  private readonly activationOtps = new Map<string, PendingActivationOtp>();

  constructor(
    @InjectRepository(UserBiometricDevice)
    private readonly deviceRepository: Repository<UserBiometricDevice>,
    @Optional()
    @InjectRepository(User)
    private readonly userRepository?: Repository<User>,
    @Optional()
    private readonly webAuthnService?: WebAuthnService,
    @Optional()
    private readonly smtpService?: SmtpService,
  ) {}

  findAll(userId?: string): Promise<UserBiometricDevice[]> {
    if (userId) {
      return this.deviceRepository.find({
        where: { user_id: userId },
        order: { created_at: 'DESC' },
      });
    }
    return this.deviceRepository.find({ order: { created_at: 'DESC' } });
  }

  async findOne(id: string): Promise<UserBiometricDevice> {
    const device = await this.deviceRepository.findOneBy({ id });
    if (!device) {
      throw new NotFoundException(
        `Dispositivo biométrico con id ${id} no encontrado`,
      );
    }
    return device;
  }

  async create(
    data: CreateUserBiometricDeviceDto,
  ): Promise<UserBiometricDevice> {
    if (!data.device_fingerprint?.trim() || !data.public_key?.trim()) {
      throw new BadRequestException(
        'La huella del dispositivo y la clave pública son obligatorias',
      );
    }

    const existing = await this.deviceRepository.findOneBy({
      device_fingerprint: data.device_fingerprint.trim(),
    });
    if (existing) {
      throw new ConflictException(
        'Ya existe un dispositivo registrado con esa huella digital',
      );
    }

    const device = this.deviceRepository.create({
      user_id: data.user_id,
      device_fingerprint: data.device_fingerprint.trim(),
      public_key: data.public_key,
      enabled: data.enabled ?? true,
      failed_attempts: 0,
      last_verified_at: null,
    });
    return this.deviceRepository.save(device);
  }

  async update(
    id: string,
    data: UpdateUserBiometricDeviceDto,
  ): Promise<UserBiometricDevice> {
    const existing = await this.findOne(id);
    const merged = this.deviceRepository.merge(existing, data);
    return this.deviceRepository.save(merged);
  }

  async verify(id: string, success: boolean): Promise<UserBiometricDevice> {
    const device = await this.findOne(id);
    if (!device.enabled) {
      throw new BadRequestException(
        'El dispositivo biométrico está deshabilitado por exceder los intentos permitidos',
      );
    }

    if (success) {
      device.failed_attempts = 0;
      device.last_verified_at = new Date();
    } else {
      device.failed_attempts += 1;
      if (device.failed_attempts >= MAX_BIOMETRIC_ATTEMPTS) {
        device.enabled = false;
      }
    }

    return this.deviceRepository.save(device);
  }

  async remove(id: string): Promise<void> {
    const result = await this.deviceRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(
        `Dispositivo biométrico con id ${id} no encontrado`,
      );
    }
  }

  async revokeDevice(id: string): Promise<UserBiometricDevice> {
    const device = await this.findOne(id);
    const meta = this.parseMetadata(device.public_key);
    device.enabled = false;
    if (meta) {
      device.public_key = this.serializeMetadata({
        ...meta,
        status: 'revoked',
      });
    }
    return this.deviceRepository.save(device);
  }

  async generateWebAuthnRegistrationOptions(
    data: WebAuthnRegisterOptionsDto,
    userAgent?: string,
  ): Promise<WebAuthnRegisterOptionsResult> {
    const webAuthn = this.requireWebAuthnService();
    const user = await this.findUserByEmailOrThrow(
      data.email,
      'No existe una cuenta con ese correo. Regístrate primero con tu correo o Google.',
    );

    const existingDevices = await this.findAll(user.id);
    const excludeCredentialIds = existingDevices
      .filter((dev) => {
        const meta = this.parseMetadata(dev.public_key);
        return dev.enabled && meta?.status === 'active';
      })
      .map((dev) => dev.device_fingerprint);

    const options = await webAuthn.createRegistrationOptions({
      userId: user.id,
      userEmail: user.email,
      userDisplayName: user.full_name,
      excludeCredentialIds,
    });

    const deviceName = this.resolveDeviceName(data.device_name, userAgent);
    this.registerChallenges.set(user.email, {
      challenge: options.challenge,
      userId: user.id,
      email: user.email,
      deviceName,
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
    });

    return {
      options,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
      },
    };
  }

  async verifyWebAuthnRegistration(
    data: WebAuthnRegisterVerifyDto,
    userAgent?: string,
  ): Promise<WebAuthnRegisterVerifyResult> {
    const webAuthn = this.requireWebAuthnService();
    if (!this.smtpService) {
      throw new ServiceUnavailableException(
        'El servicio SMTP es obligatorio para confirmar el registro biométrico.',
      );
    }

    const email = this.normalizeAndValidateEmail(data.email);
    const pending = this.consumeChallenge(this.registerChallenges, email);
    const verified = await webAuthn.verifyRegistration(
      data.response,
      pending.challenge,
    );

    if (verified.credentialId.length > 128) {
      throw new BadRequestException(
        'El identificador de credencial biométrica excede la longitud permitida.',
      );
    }

    const existingFp = await this.deviceRepository.findOneBy({
      device_fingerprint: verified.credentialId,
    });
    if (existingFp) {
      throw new ConflictException(
        'Este dispositivo ya tiene una credencial biométrica registrada.',
      );
    }

    const deviceName = this.resolveDeviceName(
      data.device_name || pending.deviceName,
      userAgent,
    );
    const metadata: BiometricCredentialMetadata = {
      v: 1,
      publicKey: verified.publicKeyBase64Url,
      counter: verified.counter,
      transports: verified.transports,
      deviceName,
      status: 'pending_email',
    };

    const device = this.deviceRepository.create({
      user_id: pending.userId,
      device_fingerprint: verified.credentialId,
      public_key: this.serializeMetadata(metadata),
      enabled: false,
      failed_attempts: 0,
      last_verified_at: null,
    });
    const saved = await this.deviceRepository.save(device);

    const user = await this.findUserByEmailOrThrow(email);
    const code = randomInt(100000, 1000000).toString();
    let devCode: string | undefined;
    try {
      const delivery = await this.smtpService.sendBiometricActivationCode(
        user.email,
        user.full_name,
        deviceName,
        code,
        ACTIVATION_OTP_MINUTES,
      );
      devCode = delivery?.devCode;
    } catch (error) {
      await this.deviceRepository.delete(saved.id);
      throw error;
    }

    this.activationOtps.set(user.email, {
      codeHash: this.hashOtp(user.email, code),
      deviceId: saved.id,
      deviceName,
      expiresAt: Date.now() + ACTIVATION_OTP_TTL_MS,
      attempts: 0,
    });

    return {
      status: 'pending_email',
      deviceId: saved.id,
      deviceName,
      email: user.email,
      expiresInMinutes: ACTIVATION_OTP_MINUTES,
      message: devCode
        ? `Modo desarrollo (SMTP bloqueado en red local). Usa este código de 6 dígitos para activar tu biometría: ${devCode}`
        : `Enviamos un código de 6 dígitos a ${user.email} para activar tu huella/rostro.`,
      ...(devCode ? { devCode } : {}),
    };
  }

  async confirmBiometricActivation(
    data: WebAuthnConfirmEmailDto,
  ): Promise<WebAuthnConfirmEmailResult> {
    const email = this.normalizeAndValidateEmail(data.email);
    const code = (data.code ?? '').trim();
    if (!OTP_CODE_REGEX.test(code)) {
      throw new BadRequestException(
        'El código de confirmación debe tener 6 dígitos numéricos.',
      );
    }

    const pendingOtp = this.activationOtps.get(email);
    if (!pendingOtp) {
      throw new UnauthorizedException(
        'No hay una activación biométrica pendiente para este correo.',
      );
    }

    if (Date.now() > pendingOtp.expiresAt) {
      this.activationOtps.delete(email);
      throw new UnauthorizedException(
        'El código de confirmación expiró. Vuelve a registrar tu huella o rostro.',
      );
    }

    const expected = Buffer.from(pendingOtp.codeHash, 'hex');
    const actual = Buffer.from(this.hashOtp(email, code), 'hex');
    const matches =
      expected.length === actual.length && timingSafeEqual(expected, actual);

    if (!matches) {
      pendingOtp.attempts += 1;
      if (pendingOtp.attempts >= MAX_OTP_ATTEMPTS) {
        this.activationOtps.delete(email);
        throw new ForbiddenException(
          'Superaste el máximo de intentos para el código. Inicia el registro biométrico de nuevo.',
        );
      }
      throw new UnauthorizedException('Código de confirmación incorrecto.');
    }

    this.activationOtps.delete(email);
    const device = await this.findOne(pendingOtp.deviceId);
    const meta = this.parseMetadata(device.public_key);
    if (!meta) {
      throw new BadRequestException(
        'Los metadatos de la credencial biométrica no son válidos.',
      );
    }

    device.enabled = true;
    device.failed_attempts = 0;
    device.public_key = this.serializeMetadata({
      ...meta,
      status: 'active',
    });
    await this.deviceRepository.save(device);

    return {
      activated: true,
      deviceId: device.id,
      deviceName: meta.deviceName,
      email,
      message: `Biometría activada correctamente en "${meta.deviceName}".`,
    };
  }

  async generateWebAuthnLoginOptions(
    data: WebAuthnLoginOptionsDto,
  ): Promise<WebAuthnLoginOptionsResult> {
    const webAuthn = this.requireWebAuthnService();
    const user = await this.findUserByEmailOrThrow(
      data.email,
      'No existe una cuenta asociada a ese correo.',
    );

    const devices = await this.findAll(user.id);
    const active = devices
      .map((device) => ({
        device,
        meta: this.parseMetadata(device.public_key),
      }))
      .filter(
        (
          entry,
        ): entry is {
          device: UserBiometricDevice;
          meta: BiometricCredentialMetadata;
        } =>
          Boolean(entry.meta) &&
          entry.device.enabled &&
          entry.meta?.status === 'active',
      );

    if (active.length === 0) {
      const locked = devices.some((d) => {
        const meta = this.parseMetadata(d.public_key);
        return (
          Boolean(meta) &&
          meta?.status !== 'revoked' &&
          !d.enabled &&
          d.failed_attempts >= MAX_BIOMETRIC_ATTEMPTS
        );
      });
      if (locked) {
        throw new HttpException(
          'Acceso biométrico bloqueado tras 3 intentos fallidos. Ingresa con código por correo o Google.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const pendingEmail = devices.some(
        (d) => this.parseMetadata(d.public_key)?.status === 'pending_email',
      );
      if (pendingEmail) {
        throw new BadRequestException(
          'Tu biometría está pendiente de confirmación por correo. Revisa el código de 6 dígitos enviado.',
        );
      }

      throw new NotFoundException(
        'No tienes huella o reconocimiento facial activo para este correo. Actívalo primero.',
      );
    }

    const options = await webAuthn.createAuthenticationOptions(
      active.map((entry) => ({
        id: entry.device.device_fingerprint,
        transports: entry.meta.transports,
      })),
    );

    this.authChallenges.set(user.email, {
      challenge: options.challenge,
      userId: user.id,
      email: user.email,
      deviceName: '',
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
    });

    return {
      options,
      deviceCount: active.length,
    };
  }

  async verifyWebAuthnLogin(
    data: WebAuthnLoginVerifyDto,
  ): Promise<WebAuthnLoginVerifyResult> {
    const webAuthn = this.requireWebAuthnService();
    const user = await this.findUserByEmailOrThrow(data.email);
    const pending = this.consumeChallenge(this.authChallenges, user.email);

    const credentialId = data.response?.id;
    const device = credentialId
      ? await this.deviceRepository.findOneBy({
          device_fingerprint: credentialId,
        })
      : null;

    if (!device || device.user_id !== user.id) {
      throw new UnauthorizedException(
        'La credencial biométrica no corresponde a esta cuenta.',
      );
    }

    const meta = this.parseMetadata(device.public_key);
    if (!meta || !device.enabled || meta.status !== 'active') {
      throw new HttpException(
        'Este dispositivo biométrico está deshabilitado o revocado.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    let verification;
    try {
      verification = await webAuthn.verifyAuthentication(
        data.response,
        pending.challenge,
        {
          id: device.device_fingerprint,
          publicKeyBase64Url: meta.publicKey,
          counter: meta.counter,
          transports: meta.transports,
        },
      );
    } catch {
      return this.applyFailedAttempt(device, meta, user);
    }

    if (!verification.verified) {
      return this.applyFailedAttempt(device, meta, user);
    }

    if (meta.counter > 0 && verification.newCounter <= meta.counter) {
      device.enabled = false;
      device.public_key = this.serializeMetadata({
        ...meta,
        status: 'revoked',
      });
      await this.deviceRepository.save(device);
      throw new UnauthorizedException(
        'Se detectó una anomalía en el contador de seguridad; la credencial fue revocada.',
      );
    }

    const verifiedAt = new Date();
    device.failed_attempts = 0;
    device.last_verified_at = verifiedAt;
    device.public_key = this.serializeMetadata({
      ...meta,
      counter: verification.newCounter,
    });
    await this.deviceRepository.save(device);

    void this.smtpService?.sendBiometricLoginAlert(
      user.email,
      user.full_name,
      meta.deviceName,
    );

    return {
      user: { ...user, password_hash: null },
      device: {
        id: device.id,
        deviceName: meta.deviceName,
        lastVerifiedAt: verifiedAt,
      },
    };
  }

  async recordWebAuthnLoginFailure(
    data: WebAuthnLoginFailDto,
  ): Promise<WebAuthnFailureResult> {
    const user = await this.findUserByEmailOrThrow(data.email);
    const devices = await this.findAll(user.id);
    const active = devices.find(
      (d) => d.enabled && this.parseMetadata(d.public_key)?.status === 'active',
    );
    if (!active) {
      throw new NotFoundException(
        'No hay dispositivo biométrico activo para registrar intentos.',
      );
    }

    const meta = this.parseMetadata(active.public_key);
    active.failed_attempts += 1;
    const blocked = active.failed_attempts >= MAX_BIOMETRIC_ATTEMPTS;
    if (blocked) {
      active.enabled = false;
    }
    await this.deviceRepository.save(active);

    if (blocked) {
      void this.smtpService?.sendBiometricLockoutAlert(
        user.email,
        user.full_name,
        meta?.deviceName ?? 'Dispositivo biométrico',
      );
    }

    return {
      failedAttempts: active.failed_attempts,
      remainingAttempts: Math.max(
        0,
        MAX_BIOMETRIC_ATTEMPTS - active.failed_attempts,
      ),
      blocked,
    };
  }

  private async applyFailedAttempt(
    device: UserBiometricDevice,
    meta: BiometricCredentialMetadata,
    user: User,
  ): Promise<never> {
    device.failed_attempts += 1;
    const blocked = device.failed_attempts >= MAX_BIOMETRIC_ATTEMPTS;
    if (blocked) {
      device.enabled = false;
    }
    await this.deviceRepository.save(device);

    if (blocked) {
      void this.smtpService?.sendBiometricLockoutAlert(
        user.email,
        user.full_name,
        meta.deviceName,
      );
      throw new HttpException(
        'Biometría bloqueada temporalmente tras 3 intentos fallidos. Ingresa con código por correo o Google.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const remaining = MAX_BIOMETRIC_ATTEMPTS - device.failed_attempts;
    throw new UnauthorizedException(
      `Verificación biométrica fallida. Te quedan ${remaining} intento(s).`,
    );
  }

  async registerBiometricPattern(
    data: RegisterBiometricPatternDto,
    userAgent?: string,
  ): Promise<PatternRegisterResult> {
    if (!this.userRepository) {
      throw new ServiceUnavailableException(
        'El repositorio de usuarios no está disponible.',
      );
    }

    const { normalized, dotsCount } = this.normalizeAndValidatePattern(
      data.pattern,
    );
    const user = await this.resolveUserByIdOrEmail(data.user_id, data.email);
    const deviceName = this.resolveDeviceName(
      data.device_name || 'Patrón de puntos 3x3',
      userAgent,
    );
    const patternHash = await bcrypt.hash(normalized, 10);
    const fingerprint = `pattern:${user.id}`;

    const existing = await this.deviceRepository.findOneBy({
      device_fingerprint: fingerprint,
    });

    const metadata = JSON.stringify({
      v: 1,
      type: 'pattern',
      deviceName,
      dotsCount,
    });

    const entity = existing
      ? Object.assign(existing, {
          user_id: user.id,
          public_key: metadata,
          pattern_hash: patternHash,
          enabled: true,
          failed_attempts: 0,
          last_verified_at: null,
        })
      : this.deviceRepository.create({
          user_id: user.id,
          device_fingerprint: fingerprint,
          public_key: metadata,
          pattern_hash: patternHash,
          enabled: true,
          failed_attempts: 0,
          last_verified_at: null,
        });

    const saved = await this.deviceRepository.save(entity);
    return {
      id: saved.id,
      user_id: user.id,
      deviceName,
      dotsCount,
      enabled: saved.enabled,
      message: 'Patrón biométrico guardado correctamente.',
    };
  }

  async verifyBiometricPatternLogin(
    data: VerifyBiometricPatternDto,
  ): Promise<WebAuthnLoginVerifyResult> {
    const email = this.normalizeAndValidateEmail(data.email);
    const { normalized } = this.normalizeAndValidatePattern(data.pattern);
    const user = await this.findUserByEmailOrThrow(email);

    const device = await this.deviceRepository.findOneBy({
      user_id: user.id,
      device_fingerprint: `pattern:${user.id}`,
    });
    if (!device || !device.pattern_hash) {
      throw new NotFoundException(
        'No tienes un patrón biométrico registrado para este correo.',
      );
    }

    if (!device.enabled || device.failed_attempts >= MAX_BIOMETRIC_ATTEMPTS) {
      throw new HttpException(
        'Acceso biométrico bloqueado tras 3 intentos fallidos. Ingresa con contraseña o código por correo.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const deviceName = this.extractPatternDeviceName(device.public_key);
    const matched = await bcrypt.compare(normalized, device.pattern_hash);
    if (!matched) {
      const nextAttempts = device.failed_attempts + 1;
      const blocked = nextAttempts >= MAX_BIOMETRIC_ATTEMPTS;
      device.failed_attempts = nextAttempts;
      if (blocked) {
        device.enabled = false;
      }
      await this.deviceRepository.save(device);

      if (blocked) {
        void this.smtpService?.sendBiometricLockoutAlert(
          user.email,
          user.full_name,
          deviceName,
        );
        throw new HttpException(
          'Acceso biométrico bloqueado tras 3 intentos fallidos. Ingresa con contraseña o código por correo.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const remaining = MAX_BIOMETRIC_ATTEMPTS - device.failed_attempts;
      throw new UnauthorizedException(
        `Patrón incorrecto. Intentos restantes: ${remaining}.`,
      );
    }

    const now = new Date();
    device.failed_attempts = 0;
    device.last_verified_at = now;
    await this.deviceRepository.save(device);

    void this.smtpService?.sendBiometricLoginAlert(
      user.email,
      user.full_name,
      deviceName,
    );

    return {
      user: { ...user, password_hash: null },
      device: {
        id: device.id,
        deviceName,
        lastVerifiedAt: now,
      },
    };
  }

  private normalizeAndValidatePattern(rawPattern?: string): {
    normalized: string;
    dotsCount: number;
  } {
    const tokens = (rawPattern ?? '')
      .replace(/[^1-9]/g, '')
      .split('')
      .filter((token) => token.length > 0);
    const uniqueCount = new Set(tokens).size;

    if (
      tokens.length < 4 ||
      tokens.length > 9 ||
      uniqueCount !== tokens.length
    ) {
      throw new BadRequestException(
        'El patrón biométrico debe conectar entre 4 y 9 puntos distintos.',
      );
    }

    return {
      normalized: tokens.join('-'),
      dotsCount: tokens.length,
    };
  }

  private async resolveUserByIdOrEmail(
    userId?: string,
    rawEmail?: string,
  ): Promise<User> {
    if (userId?.trim()) {
      const user = await this.userRepository?.findOneBy({ id: userId.trim() });
      if (!user) {
        throw new NotFoundException('Usuario no encontrado.');
      }
      return user;
    }
    if (rawEmail?.trim()) {
      return this.findUserByEmailOrThrow(rawEmail);
    }
    throw new BadRequestException(
      'Debes indicar user_id o email para registrar el patrón biométrico.',
    );
  }

  private extractPatternDeviceName(rawPublicKey: string): string {
    try {
      const parsed = JSON.parse(rawPublicKey) as { deviceName?: string };
      return parsed.deviceName?.trim() || 'Patrón de puntos 3x3';
    } catch {
      return 'Patrón de puntos 3x3';
    }
  }

  private requireWebAuthnService(): WebAuthnService {
    if (!this.userRepository || !this.webAuthnService) {
      throw new ServiceUnavailableException(
        'El servicio WebAuthn no está disponible en este módulo.',
      );
    }
    return this.webAuthnService;
  }

  private normalizeAndValidateEmail(rawEmail?: string): string {
    const email = (rawEmail ?? '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      throw new BadRequestException('El correo electrónico no es válido.');
    }
    return email;
  }

  private async findUserByEmailOrThrow(
    rawEmail: string,
    notFoundMessage = 'Usuario no encontrado para ese correo.',
  ): Promise<User> {
    if (!this.userRepository) {
      throw new ServiceUnavailableException(
        'El repositorio de usuarios no está disponible.',
      );
    }
    const email = this.normalizeAndValidateEmail(rawEmail);
    const user = await this.userRepository.findOneBy({ email });
    if (!user) {
      throw new NotFoundException(notFoundMessage);
    }
    return user;
  }

  private consumeChallenge(
    store: Map<string, PendingWebAuthnChallenge>,
    email: string,
  ): PendingWebAuthnChallenge {
    const challenge = store.get(email);
    if (!challenge) {
      throw new UnauthorizedException(
        'El reto biométrico expiró o no existe. Inténtalo de nuevo.',
      );
    }
    store.delete(email);
    if (Date.now() > challenge.expiresAt) {
      throw new UnauthorizedException(
        'El reto biométrico expiró. Inténtalo de nuevo.',
      );
    }
    return challenge;
  }

  private resolveDeviceName(explicitName?: string, userAgent?: string): string {
    const trimmed = (explicitName ?? '').trim();
    if (trimmed.length > 0) {
      return trimmed.slice(0, 80);
    }
    const ua = userAgent ?? '';
    if (/iPhone|iPad/i.test(ua)) return 'Face ID / Touch ID en iOS';
    if (/Android/i.test(ua)) return 'Biometría Android';
    if (/Windows/i.test(ua)) return 'Windows Hello';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'Touch ID en macOS';
    return 'Navegador WebAuthn';
  }

  private serializeMetadata(meta: BiometricCredentialMetadata): string {
    return JSON.stringify(meta);
  }

  private parseMetadata(raw: string): BiometricCredentialMetadata | null {
    if (!raw?.startsWith('{')) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<BiometricCredentialMetadata>;
      if (
        parsed.v !== 1 ||
        typeof parsed.publicKey !== 'string' ||
        typeof parsed.counter !== 'number'
      ) {
        return null;
      }
      return {
        v: 1,
        publicKey: parsed.publicKey,
        counter: parsed.counter,
        transports: Array.isArray(parsed.transports)
          ? parsed.transports
          : ['internal'],
        deviceName:
          typeof parsed.deviceName === 'string' && parsed.deviceName.trim()
            ? parsed.deviceName
            : 'Dispositivo biométrico',
        status: parsed.status ?? 'active',
      };
    } catch {
      return null;
    }
  }

  private hashOtp(email: string, code: string): string {
    return createHash('sha256')
      .update(`biometric:${email}:${code}`)
      .digest('hex');
  }
}
