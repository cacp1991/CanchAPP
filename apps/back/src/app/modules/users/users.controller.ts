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
import { GoogleOAuthPublicConfig } from '../../integrations/google-oauth/google-oauth.service';
import { SmtpStatusSnapshot } from '../../integrations/smtp/smtp.service';
import { CreateUserDto } from './dto/create-user.dto';
import { GoogleOAuthLoginDto } from './dto/google-oauth-login.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { RequestGoogleCodeDto } from './dto/request-google-code.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { VerifyGoogleCodeDto } from './dto/verify-google-code.dto';
import { User, UserRole } from './entities/user.entity';
import {
  GoogleCodeRequestResult,
  GoogleCodeVerifyResult,
  GoogleOAuthProfileResult,
  UsersService,
} from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(
    @Query('role') role?: UserRole,
    @Query('email') email?: string,
  ): Promise<User[]> {
    return this.usersService.findAll({ role, email });
  }

  @Get('smtp/status')
  getSmtpStatus(): SmtpStatusSnapshot {
    return this.usersService.getSmtpStatus();
  }

  @Get('google/config')
  getGoogleOAuthConfig(): GoogleOAuthPublicConfig {
    return this.usersService.getGoogleOAuthConfig();
  }

  @Post('login')
  login(@Body() data: LoginUserDto): Promise<User> {
    return this.usersService.login(data);
  }

  @Post('google/oauth')
  loginWithGoogleOAuth(
    @Body() data: GoogleOAuthLoginDto,
  ): Promise<GoogleCodeVerifyResult> {
    return this.usersService.loginWithGoogleOAuth(data);
  }

  @Post('google/profile')
  extractGoogleOAuthProfile(
    @Body() data: GoogleOAuthLoginDto,
  ): Promise<GoogleOAuthProfileResult> {
    return this.usersService.extractGoogleOAuthProfile(data);
  }

  @Post('google/request-code')
  requestGoogleCode(
    @Body() data: RequestGoogleCodeDto,
  ): Promise<GoogleCodeRequestResult> {
    return this.usersService.requestGoogleCode(data);
  }

  @Post('google/verify-code')
  verifyGoogleCode(
    @Body() data: VerifyGoogleCodeDto,
  ): Promise<GoogleCodeVerifyResult> {
    return this.usersService.verifyGoogleCode(data);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<User> {
    return this.usersService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateUserDto): Promise<User> {
    return this.usersService.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateUserDto,
  ): Promise<User> {
    return this.usersService.update(id, data);
  }

  @Patch(':id/failed-login')
  recordFailedLogin(@Param('id', ParseUUIDPipe) id: string): Promise<User> {
    return this.usersService.recordFailedLogin(id);
  }

  @Patch(':id/reset-lockout')
  resetLockout(@Param('id', ParseUUIDPipe) id: string): Promise<User> {
    return this.usersService.resetLockout(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.usersService.remove(id);
  }
}
