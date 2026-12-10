import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { RateLimit } from '../../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../../common/guards/rate-limit.guard';
import {
  BootstrapPointResult,
  DemoSeedService,
  DemoSeedSummary,
} from './demo-seed.service';
import { BootstrapPointDto } from './dto/bootstrap-point.dto';
import { SeedCatalogDto } from './dto/seed-catalog.dto';

@Controller('demo-seed')
@UseGuards(RateLimitGuard)
export class DemoSeedController {
  constructor(private readonly demoSeedService: DemoSeedService) {}

  @Post('bootstrap')
  @RateLimit({
    limit: 3,
    windowMs: 60_000,
    keyPrefix: 'demo-seed-bootstrap',
  })
  bootstrap(@Body() body?: SeedCatalogDto): Promise<DemoSeedSummary> {
    return this.demoSeedService.seedDemoCatalog(body);
  }

  @Post('point')
  @RateLimit({
    limit: 6,
    windowMs: 60_000,
    keyPrefix: 'demo-seed-point',
  })
  bootstrapPoint(
    @Body() body: BootstrapPointDto,
  ): Promise<BootstrapPointResult> {
    return this.demoSeedService.bootstrapPoint(body);
  }
}
