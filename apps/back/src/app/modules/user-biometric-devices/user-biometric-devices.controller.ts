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
import { CreateUserBiometricDeviceDto } from './dto/create-user-biometric-device.dto';
import { UpdateUserBiometricDeviceDto } from './dto/update-user-biometric-device.dto';
import { UserBiometricDevice } from './entities/user-biometric-device.entity';
import { UserBiometricDevicesService } from './user-biometric-devices.service';

@Controller('user-biometric-devices')
export class UserBiometricDevicesController {
  constructor(
    private readonly userBiometricDevicesService: UserBiometricDevicesService,
  ) {}

  @Get()
  findAll(@Query('userId') userId?: string): Promise<UserBiometricDevice[]> {
    return this.userBiometricDevicesService.findAll(userId);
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
