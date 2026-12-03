import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';
import { UserBiometricDevicesService } from './user-biometric-devices.service';

function makeRepoMock() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data: Partial<UserBiometricDevice>) => data as UserBiometricDevice),
    save: vi.fn(async (data: UserBiometricDevice) => ({
      ...data,
      id: data.id || 'bio-1',
    })),
    merge: vi.fn((t: UserBiometricDevice, p: Partial<UserBiometricDevice>) => ({
      ...t,
      ...p,
    })),
    delete: vi.fn(),
  };
}

describe('UserBiometricDevicesService', () => {
  let repo: ReturnType<typeof makeRepoMock>;
  let service: UserBiometricDevicesService;

  beforeEach(() => {
    repo = makeRepoMock();
    service = new UserBiometricDevicesService(repo as never);
  });

  it('finds all and filters by userId', async () => {
    repo.find.mockResolvedValue([]);
    await service.findAll();
    await service.findAll('user-1');
    expect(repo.find).toHaveBeenCalledTimes(2);
  });

  it('validates create and duplicate fingerprint', async () => {
    await expect(
      service.create({ user_id: 'u1', device_fingerprint: '', public_key: '' }),
    ).rejects.toThrow(BadRequestException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'dup' });
    await expect(
      service.create({
        user_id: 'u1',
        device_fingerprint: 'fp-1',
        public_key: 'pk',
      }),
    ).rejects.toThrow(ConflictException);

    repo.findOneBy.mockResolvedValueOnce(null);
    const created = await service.create({
      user_id: 'u1',
      device_fingerprint: 'fp-1',
      public_key: 'pk',
    });
    expect(created.enabled).toBe(true);
  });

  it('disables device after 3 failed verifications and resets on success', async () => {
    const device: UserBiometricDevice = {
      id: 'bio-1',
      user_id: 'u1',
      device_fingerprint: 'fp-1',
      public_key: 'pk',
      enabled: true,
      failed_attempts: 2,
      last_verified_at: null,
      created_at: new Date(),
    };
    repo.findOneBy.mockResolvedValue(device);

    const blocked = await service.verify('bio-1', false);
    expect(blocked.enabled).toBe(false);
    expect(blocked.failed_attempts).toBe(3);

    await expect(service.verify('bio-1', true)).rejects.toThrow(
      BadRequestException,
    );

    device.enabled = true;
    const passed = await service.verify('bio-1', true);
    expect(passed.failed_attempts).toBe(0);
    expect(passed.last_verified_at).toBeInstanceOf(Date);
  });

  it('updates and removes device', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'bio-1' } as UserBiometricDevice);
    await expect(service.update('bio-1', { enabled: false })).resolves.toBeDefined();

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    repo.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.remove('bio-1')).resolves.toBeUndefined();
  });
});
