import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CreatePasswordResetTokenDto } from './dto/create-password-reset-token.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdatePasswordResetTokenDto } from './dto/update-password-reset-token.dto';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import {
  PasswordResetTokensService,
  RequestResetLinkResult,
  ResetPasswordResult,
  ValidateResetTokenResult,
} from './password-reset-tokens.service';

@Controller('password-reset-tokens')
export class PasswordResetTokensController {
  constructor(
    private readonly passwordResetTokensService: PasswordResetTokensService,
  ) {}

  @Get()
  findAll(@Query('userId') userId?: string): Promise<PasswordResetToken[]> {
    return this.passwordResetTokensService.findAll(userId);
  }

  @Get('validate')
  validateToken(
    @Query('token') token?: string,
  ): Promise<ValidateResetTokenResult> {
    return this.passwordResetTokensService.validateRawToken(token);
  }

  @Post('request-link')
  requestLink(
    @Body() data: RequestPasswordResetDto,
  ): Promise<RequestResetLinkResult> {
    return this.passwordResetTokensService.requestResetLink(data);
  }

  @Post('reset-password')
  resetPassword(@Body() data: ResetPasswordDto): Promise<ResetPasswordResult> {
    return this.passwordResetTokensService.resetPasswordWithToken(data);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PasswordResetToken> {
    return this.passwordResetTokensService.findOne(id);
  }

  @Post()
  create(
    @Body() data: CreatePasswordResetTokenDto,
  ): Promise<PasswordResetToken> {
    return this.passwordResetTokensService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdatePasswordResetTokenDto,
  ): Promise<PasswordResetToken> {
    return this.passwordResetTokensService.update(id, data);
  }

  @Patch(':id/consume')
  consume(@Param('id', ParseUUIDPipe) id: string): Promise<PasswordResetToken> {
    return this.passwordResetTokensService.consume(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.passwordResetTokensService.remove(id);
  }
}
