export type MatchLevel = 'Recreativo' | 'Intermedio' | 'Avanzado';

export interface OpenMatch {
  id: string;
  disciplineId: string;
  disciplineName: string;
  sportEmoji: string;
  venueName: string;
  scheduleLabel: string;
  level: MatchLevel;
  spotsLeft: number;
  totalSpots: number;
  joined: boolean;
  imageUrl: string;
  fallbackGradient: string;
}

export interface Tournament {
  id: string;
  name: string;
  disciplineId: string;
  disciplineName: string;
  sportEmoji: string;
  venueName: string;
  dateLabel: string;
  isoDate: string;
  prize: number;
  spotsLeft: number;
  totalSpots: number;
  registered: boolean;
  imageUrl: string;
  fallbackGradient: string;
}
