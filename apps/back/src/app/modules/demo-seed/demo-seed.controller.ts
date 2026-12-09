import { Body, Controller, Post } from '@nestjs/common';
import {
  BootstrapPointResult,
  DemoSeedService,
  DemoSeedSummary,
} from './demo-seed.service';
import { BootstrapPointDto } from './dto/bootstrap-point.dto';
import { SeedCatalogDto } from './dto/seed-catalog.dto';

@Controller('demo-seed')
export class DemoSeedController {
  constructor(private readonly demoSeedService: DemoSeedService) {}

  @Post('bootstrap')
  bootstrap(@Body() body?: SeedCatalogDto): Promise<DemoSeedSummary> {
    return this.demoSeedService.seedDemoCatalog(body);
  }

  @Post('point')
  bootstrapPoint(
    @Body() body: BootstrapPointDto,
  ): Promise<BootstrapPointResult> {
    return this.demoSeedService.bootstrapPoint(body);
  }
}
