import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserLocation } from './entities/user-location.entity';
import { UserLocationsController } from './user-locations.controller';
import { UserLocationsService } from './user-locations.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserLocation])],
  controllers: [UserLocationsController],
  providers: [UserLocationsService],
  exports: [UserLocationsService, TypeOrmModule],
})
export class UserLocationsModule {}
