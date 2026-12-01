import { computed, Injectable, signal } from '@angular/core';
import { Court, SportDiscipline, Venue } from '../models';

export type GpsPermissionState = 'idle' | 'precise' | 'approximate' | 'denied';

const INITIAL_DISCIPLINES: SportDiscipline[] = [
  {
    id: 'tenis',
    name: 'Tenis',
    iconEmoji: '🎾',
    imageUrl:
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #164e63 0%, #0f172a 100%)',
    venuesCount: 4,
  },
  {
    id: 'padel',
    name: 'Pádel',
    iconEmoji: '🏓',
    imageUrl:
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #065f46 0%, #0f172a 100%)',
    venuesCount: 6,
  },
  {
    id: 'futbol',
    name: 'Fútbol',
    iconEmoji: '⚽',
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #14532d 0%, #0f172a 100%)',
    venuesCount: 9,
  },
  {
    id: 'squash',
    name: 'Squash',
    iconEmoji: '🟡',
    imageUrl:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #7c2d12 0%, #0f172a 100%)',
    venuesCount: 3,
  },
  {
    id: 'voleibol',
    name: 'Voleibol',
    iconEmoji: '🏐',
    imageUrl:
      'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
    venuesCount: 4,
  },
  {
    id: 'voley-playa',
    name: 'Vóley playa',
    iconEmoji: '🏖️',
    imageUrl:
      'https://images.unsplash.com/photo-1592656094267-764a45160876?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #78350f 0%, #0f172a 100%)',
    venuesCount: 2,
  },
  {
    id: 'simulador-golf',
    name: 'Simulador de golf',
    iconEmoji: '⛳',
    imageUrl:
      'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)',
    venuesCount: 2,
  },
  {
    id: 'bolirana',
    name: 'Bolirana',
    iconEmoji: '🎯',
    imageUrl:
      'https://images.unsplash.com/photo-1511882150382-421056c89033?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #581c87 0%, #0f172a 100%)',
    venuesCount: 3,
  },
  {
    id: 'yoga',
    name: 'Yoga',
    iconEmoji: '🧘',
    imageUrl:
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #134e4a 0%, #0f172a 100%)',
    venuesCount: 3,
  },
  {
    id: 'ping-pong',
    name: 'Ping pong',
    iconEmoji: '🏓',
    imageUrl:
      'https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #831843 0%, #0f172a 100%)',
    venuesCount: 4,
  },
];

const INITIAL_VENUES: Venue[] = [
  {
    id: 'venue-1',
    name: 'Pádel Club Zona T',
    neighborhood: 'Zona T',
    city: 'Bogotá',
    address: 'Calle 82 # 12-45',
    distanceKm: 1.2,
    rating: 4.9,
    disciplines: ['padel', 'tenis'],
    imageUrl:
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-2',
    name: 'Golazo F5 Chicó',
    neighborhood: 'Chicó',
    city: 'Bogotá',
    address: 'Carrera 15 # 93-20',
    distanceKm: 2.1,
    rating: 4.8,
    disciplines: ['futbol', 'voley-playa'],
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-3',
    name: 'Arena Usaquén',
    neighborhood: 'Usaquén',
    city: 'Bogotá',
    address: 'Calle 119 # 6A-30',
    distanceKm: 3.4,
    rating: 4.8,
    disciplines: ['tenis', 'padel', 'squash'],
    imageUrl:
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-4',
    name: 'Coliseo Salitre',
    neighborhood: 'Salitre',
    city: 'Bogotá',
    address: 'Calle 63 # 68-45',
    distanceKm: 4.6,
    rating: 4.7,
    disciplines: ['voleibol', 'futbol', 'ping-pong'],
    imageUrl:
      'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-5',
    name: 'Swing Lab Golf',
    neighborhood: 'Parque 93',
    city: 'Bogotá',
    address: 'Calle 93A # 13-18',
    distanceKm: 1.8,
    rating: 4.9,
    disciplines: ['simulador-golf', 'yoga'],
    imageUrl:
      'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-6',
    name: 'Club Chapinero Sport',
    neighborhood: 'Chapinero',
    city: 'Bogotá',
    address: 'Carrera 7 # 54-12',
    distanceKm: 2.7,
    rating: 4.6,
    disciplines: ['squash', 'bolirana', 'ping-pong'],
    imageUrl:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-7',
    name: 'Zen Yoga Virrey',
    neighborhood: 'El Virrey',
    city: 'Bogotá',
    address: 'Calle 88 # 16-24',
    distanceKm: 1.5,
    rating: 4.9,
    disciplines: ['yoga'],
    imageUrl:
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'venue-8',
    name: 'Arena Playa Bogotá',
    neighborhood: 'Suba',
    city: 'Bogotá',
    address: 'Av. Suba # 127-60',
    distanceKm: 6.1,
    rating: 4.7,
    disciplines: ['voley-playa', 'bolirana'],
    imageUrl:
      'https://images.unsplash.com/photo-1592656094267-764a45160876?auto=format&fit=crop&w=700&q=80',
  },
];

const INITIAL_COURTS: Court[] = [
  {
    id: 'court-1',
    name: 'Cancha 2 Cubierta',
    disciplineId: 'padel',
    disciplineName: 'Pádel',
    venueId: 'venue-1',
    venueName: 'Pádel Club Zona T',
    neighborhood: 'Zona T',
    city: 'Bogotá',
    schedule: '06:00 - 23:00',
    pricePerHour: 90000,
    distanceKm: 1.2,
  },
  {
    id: 'court-2',
    name: 'Cancha Sintética F5 Norte',
    disciplineId: 'futbol',
    disciplineName: 'Fútbol',
    venueId: 'venue-2',
    venueName: 'Golazo F5 Chicó',
    neighborhood: 'Chicó',
    city: 'Bogotá',
    schedule: '07:00 - 23:00',
    pricePerHour: 130000,
    distanceKm: 2.1,
  },
  {
    id: 'court-3',
    name: 'Pista Central Arcilla',
    disciplineId: 'tenis',
    disciplineName: 'Tenis',
    venueId: 'venue-3',
    venueName: 'Arena Usaquén',
    neighborhood: 'Usaquén',
    city: 'Bogotá',
    schedule: '06:00 - 22:00',
    pricePerHour: 85000,
    distanceKm: 3.4,
  },
  {
    id: 'court-4',
    name: 'Cancha Múltiple 1',
    disciplineId: 'voleibol',
    disciplineName: 'Voleibol',
    venueId: 'venue-4',
    venueName: 'Coliseo Salitre',
    neighborhood: 'Salitre',
    city: 'Bogotá',
    schedule: '08:00 - 22:00',
    pricePerHour: 110000,
    distanceKm: 4.6,
  },
  {
    id: 'court-5',
    name: 'Cabina TrackMan Pro',
    disciplineId: 'simulador-golf',
    disciplineName: 'Simulador de golf',
    venueId: 'venue-5',
    venueName: 'Swing Lab Golf',
    neighborhood: 'Parque 93',
    city: 'Bogotá',
    schedule: '09:00 - 22:00',
    pricePerHour: 150000,
    distanceKm: 1.8,
  },
  {
    id: 'court-6',
    name: 'Cancha Cristal Squash 1',
    disciplineId: 'squash',
    disciplineName: 'Squash',
    venueId: 'venue-6',
    venueName: 'Club Chapinero Sport',
    neighborhood: 'Chapinero',
    city: 'Bogotá',
    schedule: '07:00 - 22:00',
    pricePerHour: 65000,
    distanceKm: 2.7,
  },
  {
    id: 'court-7',
    name: 'Pista Arena Sur',
    disciplineId: 'voley-playa',
    disciplineName: 'Vóley playa',
    venueId: 'venue-8',
    venueName: 'Arena Playa Bogotá',
    neighborhood: 'Suba',
    city: 'Bogotá',
    schedule: '08:00 - 21:00',
    pricePerHour: 95000,
    distanceKm: 6.1,
  },
  {
    id: 'court-8',
    name: 'Salón Bolirana VIP',
    disciplineId: 'bolirana',
    disciplineName: 'Bolirana',
    venueId: 'venue-6',
    venueName: 'Club Chapinero Sport',
    neighborhood: 'Chapinero',
    city: 'Bogotá',
    schedule: '14:00 - 23:00',
    pricePerHour: 45000,
    distanceKm: 2.7,
  },
  {
    id: 'court-9',
    name: 'Sala Terracota Virrey',
    disciplineId: 'yoga',
    disciplineName: 'Yoga',
    venueId: 'venue-7',
    venueName: 'Zen Yoga Virrey',
    neighborhood: 'El Virrey',
    city: 'Bogotá',
    schedule: '06:00 - 20:00',
    pricePerHour: 55000,
    distanceKm: 1.5,
  },
  {
    id: 'court-10',
    name: 'Mesa Olímpica Pro',
    disciplineId: 'ping-pong',
    disciplineName: 'Ping pong',
    venueId: 'venue-4',
    venueName: 'Coliseo Salitre',
    neighborhood: 'Salitre',
    city: 'Bogotá',
    schedule: '09:00 - 22:00',
    pricePerHour: 35000,
    distanceKm: 4.6,
  },
];

@Injectable({
  providedIn: 'root',
})
export class CatalogService {
  private readonly _disciplines =
    signal<SportDiscipline[]>(INITIAL_DISCIPLINES);
  private readonly _venues = signal<Venue[]>(INITIAL_VENUES);
  private readonly _courts = signal<Court[]>(INITIAL_COURTS);
  private readonly _gpsState = signal<GpsPermissionState>('idle');

  readonly disciplines = this._disciplines.asReadonly();
  readonly venues = this._venues.asReadonly();
  readonly courts = this._courts.asReadonly();
  readonly gpsState = this._gpsState.asReadonly();

  readonly isGpsEnabled = computed(
    () => this._gpsState() === 'precise' || this._gpsState() === 'approximate',
  );

  readonly orderedCourts = computed(() => {
    const list = [...this._courts()];
    if (this.isGpsEnabled()) {
      return list.sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return list;
  });

  setGpsPermission(mode: GpsPermissionState): void {
    this._gpsState.set(mode);
  }

  getDisciplineName(disciplineId: string): string {
    return (
      this._disciplines().find((item) => item.id === disciplineId)?.name ??
      disciplineId
    );
  }

  addCourt(input: {
    name: string;
    disciplineId: string;
    venueName: string;
    schedule: string;
    pricePerHour: number;
  }): { ok: boolean; message: string; court?: Court } {
    const normalizedCourt = input.name.trim().toLowerCase();
    const normalizedVenue = input.venueName.trim().toLowerCase();

    const duplicate = this._courts().some(
      (court) =>
        court.name.trim().toLowerCase() === normalizedCourt &&
        court.venueName.trim().toLowerCase() === normalizedVenue,
    );

    if (duplicate) {
      return {
        ok: false,
        message: 'Ya existe una cancha registrada con ese nombre en esta sede',
      };
    }

    const existingVenue = this._venues().find(
      (v) => v.name.trim().toLowerCase() === normalizedVenue,
    );
    const venueId = existingVenue?.id ?? `venue-${Date.now()}`;
    const distanceKm = existingVenue?.distanceKm ?? 2.4;
    const neighborhood = existingVenue?.neighborhood ?? 'Bogotá';
    const disciplineName = this.getDisciplineName(input.disciplineId);

    const created: Court = {
      id: `court-${Date.now()}`,
      name: input.name.trim(),
      disciplineId: input.disciplineId,
      disciplineName,
      venueId,
      venueName: input.venueName.trim(),
      neighborhood,
      city: 'Bogotá',
      schedule: input.schedule.trim(),
      pricePerHour: Number(input.pricePerHour),
      distanceKm,
    };

    this._courts.update((list) => [created, ...list]);
    return {
      ok: true,
      message: 'Cancha guardada',
      court: created,
    };
  }
}
