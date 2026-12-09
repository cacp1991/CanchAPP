import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OpenMatch } from './entities/open-match.entity';
import { OpenMatchesController } from './open-matches.controller';
import { OpenMatchesService } from './open-matches.service';

@Module({
  imports: [TypeOrmModule.forFeature([OpenMatch])],
  controllers: [OpenMatchesController],
  providers: [OpenMatchesService],
  exports: [OpenMatchesService, TypeOrmModule],
})
export class OpenMatchesModule {}
