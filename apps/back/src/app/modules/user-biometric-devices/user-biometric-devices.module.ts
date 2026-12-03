import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';
import { UserBiometricDevicesController } from './user-biometric-devices.controller';
import { UserBiometricDevicesService } from './user-biometric-devices.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserBiometricDevice])],
  controllers: [UserBiometricDevicesController],
  providers: [UserBiometricDevicesService],
  exports: [UserBiometricDevicesService, TypeOrmModule],
})
export class UserBiometricDevicesModule {}
