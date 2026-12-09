import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmtpModule } from '../../integrations/smtp/smtp.module';
import { User } from '../users/entities/user.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { PasswordResetTokensController } from './password-reset-tokens.controller';
import { PasswordResetTokensService } from './password-reset-tokens.service';

@Module({
  imports: [TypeOrmModule.forFeature([PasswordResetToken, User]), SmtpModule],
  controllers: [PasswordResetTokensController],
  providers: [PasswordResetTokensService],
  exports: [PasswordResetTokensService, TypeOrmModule],
})
export class PasswordResetTokensModule {}
