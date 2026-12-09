import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Court } from '../courts/entities/court.entity';
import { CreateVenueWithCourtDto } from './dto/create-venue-with-court.dto';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { Venue } from './entities/venue.entity';
import {
  VenueBounds,
  VenueMapSummary,
  VenuesService,
  VenueWithDistance,
} from './venues.service';

function parseBounds(
  neLat?: string,
  neLng?: string,
  swLat?: string,
  swLng?: string,
): VenueBounds | undefined {
  if (
    neLat === undefined ||
    neLng === undefined ||
    swLat === undefined ||
    swLng === undefined
  ) {
    return undefined;
  }
  return {
    neLat: Number(neLat),
    neLng: Number(neLng),
    swLat: Number(swLat),
    swLng: Number(swLng),
  };
}

@Controller('venues')
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('neLat') neLat?: string,
    @Query('neLng') neLng?: string,
    @Query('swLat') swLat?: string,
    @Query('swLng') swLng?: string,
  ): Promise<VenueWithDistance[]> {
    return this.venuesService.findAll({
      q,
      city,
      lat: lat !== undefined ? Number(lat) : undefined,
      lng: lng !== undefined ? Number(lng) : undefined,
      radiusKm: radiusKm !== undefined ? Number(radiusKm) : undefined,
      bounds: parseBounds(neLat, neLng, swLat, swLng),
    });
  }

  @Get('map')
  findForMap(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('neLat') neLat?: string,
    @Query('neLng') neLng?: string,
    @Query('swLat') swLat?: string,
    @Query('swLng') swLng?: string,
  ): Promise<VenueMapSummary[]> {
    return this.venuesService.findForMap({
      q,
      city,
      lat: lat !== undefined ? Number(lat) : undefined,
      lng: lng !== undefined ? Number(lng) : undefined,
      radiusKm: radiusKm !== undefined ? Number(radiusKm) : undefined,
      bounds: parseBounds(neLat, neLng, swLat, swLng),
    });
  }

  @Get('map-config')
  getMapConfig(): { mapbox_access_token: string; configured: boolean } {
    return this.venuesService.getMapConfig();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Venue> {
    return this.venuesService.findOne(id);
  }

  @Post()
  create(@Body() data: CreateVenueDto): Promise<Venue> {
    return this.venuesService.create(data);
  }

  @Post('with-court')
  createWithCourt(
    @Body() data: CreateVenueWithCourtDto,
  ): Promise<{ venue: Venue; court: Court }> {
    return this.venuesService.createWithCourt(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateVenueDto,
  ): Promise<Venue> {
    return this.venuesService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.venuesService.remove(id);
  }
}
