import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserBiometricDeviceDto } from './dto/create-user-biometric-device.dto';
import { UpdateUserBiometricDeviceDto } from './dto/update-user-biometric-device.dto';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';

const MAX_BIOMETRIC_ATTEMPTS = 3;

@Injectable()
export class UserBiometricDevicesService {
  constructor(
    @InjectRepository(UserBiometricDevice)
    private readonly deviceRepository: Repository<UserBiometricDevice>,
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
}
