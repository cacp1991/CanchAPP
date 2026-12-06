import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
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
import {
  PatternRegisterResult,
  UserBiometricDevicesService,
  WebAuthnConfirmEmailResult,
  WebAuthnFailureResult,
  WebAuthnLoginOptionsResult,
  WebAuthnLoginVerifyResult,
  WebAuthnRegisterOptionsResult,
  WebAuthnRegisterVerifyResult,
} from './user-biometric-devices.service';

@Controller('user-biometric-devices')
export class UserBiometricDevicesController {
  constructor(
    private readonly userBiometricDevicesService: UserBiometricDevicesService,
  ) {}

  @Get()
  findAll(@Query('userId') userId?: string): Promise<UserBiometricDevice[]> {
    return this.userBiometricDevicesService.findAll(userId);
  }

  @Post('webauthn/register/options')
  getWebAuthnRegisterOptions(
    @Body() data: WebAuthnRegisterOptionsDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<WebAuthnRegisterOptionsResult> {
    return this.userBiometricDevicesService.generateWebAuthnRegistrationOptions(
      data,
      userAgent,
    );
  }

  @Post('webauthn/register/verify')
  verifyWebAuthnRegister(
    @Body() data: WebAuthnRegisterVerifyDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<WebAuthnRegisterVerifyResult> {
    return this.userBiometricDevicesService.verifyWebAuthnRegistration(
      data,
      userAgent,
    );
  }

  @Post('webauthn/register/confirm')
  confirmWebAuthnRegister(
    @Body() data: WebAuthnConfirmEmailDto,
  ): Promise<WebAuthnConfirmEmailResult> {
    return this.userBiometricDevicesService.confirmBiometricActivation(data);
  }

  @Post('webauthn/login/options')
  getWebAuthnLoginOptions(
    @Body() data: WebAuthnLoginOptionsDto,
  ): Promise<WebAuthnLoginOptionsResult> {
    return this.userBiometricDevicesService.generateWebAuthnLoginOptions(data);
  }

  @Post('webauthn/login/verify')
  verifyWebAuthnLogin(
    @Body() data: WebAuthnLoginVerifyDto,
  ): Promise<WebAuthnLoginVerifyResult> {
    return this.userBiometricDevicesService.verifyWebAuthnLogin(data);
  }

  @Post('webauthn/login/fail')
  recordWebAuthnFailure(
    @Body() data: WebAuthnLoginFailDto,
  ): Promise<WebAuthnFailureResult> {
    return this.userBiometricDevicesService.recordWebAuthnLoginFailure(data);
  }

  @Post('pattern/register')
  registerPattern(
    @Body() data: RegisterBiometricPatternDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<PatternRegisterResult> {
    return this.userBiometricDevicesService.registerBiometricPattern(
      data,
      userAgent,
    );
  }

  @Post('pattern/login')
  verifyPatternLogin(
    @Body() data: VerifyBiometricPatternDto,
  ): Promise<WebAuthnLoginVerifyResult> {
    return this.userBiometricDevicesService.verifyBiometricPatternLogin(data);
  }

  @Patch(':id/revoke')
  revoke(@Param('id', ParseUUIDPipe) id: string): Promise<UserBiometricDevice> {
    return this.userBiometricDevicesService.revokeDevice(id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserBiometricDevice> {
    return this.userBiometricDevicesService.findOne(id);
  }

  @Post()
  create(
    @Body() data: CreateUserBiometricDeviceDto,
  ): Promise<UserBiometricDevice> {
    return this.userBiometricDevicesService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateUserBiometricDeviceDto,
  ): Promise<UserBiometricDevice> {
    return this.userBiometricDevicesService.update(id, data);
  }

  @Patch(':id/verify')
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { success: boolean },
  ): Promise<UserBiometricDevice> {
    return this.userBiometricDevicesService.verify(id, Boolean(body?.success));
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.userBiometricDevicesService.remove(id);
  }
}
