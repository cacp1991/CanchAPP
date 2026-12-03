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
import { CreateUserDto } from './dto/create-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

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

  @Post('login')
  login(@Body() data: LoginUserDto): Promise<User> {
    return this.usersService.login(data);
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
