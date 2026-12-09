import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmtpModule } from '../../integrations/smtp/smtp.module';
import { WebAuthnModule } from '../../integrations/webauthn/webauthn.module';
import { User } from '../users/entities/user.entity';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';
import { UserBiometricDevicesController } from './user-biometric-devices.controller';
import { UserBiometricDevicesService } from './user-biometric-devices.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserBiometricDevice, User]),
    WebAuthnModule,
    SmtpModule,
  ],
  controllers: [UserBiometricDevicesController],
  providers: [UserBiometricDevicesService],
  exports: [UserBiometricDevicesService, TypeOrmModule],
})
export class UserBiometricDevicesModule {}
