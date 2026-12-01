export interface SportDiscipline {
  id: string;
  name: string;
  iconEmoji: string;
  imageUrl: string;
  fallbackGradient: string;
  venuesCount: number;
}

export interface Venue {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  address: string;
  distanceKm: number;
  rating: number;
  disciplines: string[];
  imageUrl: string;
}

export interface Court {
  id: string;
  name: string;
  disciplineId: string;
  disciplineName: string;
  venueId: string;
  venueName: string;
  neighborhood: string;
  city: string;
  schedule: string;
  pricePerHour: number;
  distanceKm: number;
}
