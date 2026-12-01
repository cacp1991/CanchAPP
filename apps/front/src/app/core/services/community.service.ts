import { Injectable, signal } from '@angular/core';
import { OpenMatch, Tournament } from '../models';

const INITIAL_MATCHES: OpenMatch[] = [
  {
    id: 'match-1',
    disciplineId: 'padel',
    disciplineName: 'Pádel',
    sportEmoji: '🏓',
    venueName: 'Pádel Club Zona T',
    scheduleLabel: 'Hoy 19:00',
    level: 'Intermedio',
    spotsLeft: 1,
    totalSpots: 4,
    joined: false,
    imageUrl:
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #065f46 0%, #0f172a 100%)',
  },
  {
    id: 'match-2',
    disciplineId: 'futbol',
    disciplineName: 'Fútbol',
    sportEmoji: '⚽',
    venueName: 'Golazo F5 Chicó',
    scheduleLabel: 'Hoy 20:00',
    level: 'Recreativo',
    spotsLeft: 3,
    totalSpots: 10,
    joined: false,
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #14532d 0%, #0f172a 100%)',
  },
  {
    id: 'match-3',
    disciplineId: 'tenis',
    disciplineName: 'Tenis',
    sportEmoji: '🎾',
    venueName: 'Arena Usaquén',
    scheduleLabel: 'Mañana 07:00',
    level: 'Avanzado',
    spotsLeft: 1,
    totalSpots: 2,
    joined: false,
    imageUrl:
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #164e63 0%, #0f172a 100%)',
  },
  {
    id: 'match-4',
    disciplineId: 'voleibol',
    disciplineName: 'Voleibol',
    sportEmoji: '🏐',
    venueName: 'Coliseo Salitre',
    scheduleLabel: 'Mañana 18:00',
    level: 'Intermedio',
    spotsLeft: 0,
    totalSpots: 12,
    joined: false,
    imageUrl:
      'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
  },
];

const INITIAL_TOURNAMENTS: Tournament[] = [
  {
    id: 'tour-1',
    name: 'Copa Nocturna de Pádel',
    disciplineId: 'padel',
    disciplineName: 'Pádel',
    sportEmoji: '🏓',
    venueName: 'Pádel Club Zona T',
    dateLabel: '15 Nov',
    isoDate: '2026-12-15',
    prize: 3000000,
    spotsLeft: 6,
    totalSpots: 16,
    registered: true,
    imageUrl:
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #065f46 0%, #0f172a 100%)',
  },
  {
    id: 'tour-2',
    name: 'Open Tenis Usaquén',
    disciplineId: 'tenis',
    disciplineName: 'Tenis',
    sportEmoji: '🎾',
    venueName: 'Arena Usaquén',
    dateLabel: '22 Nov',
    isoDate: '2026-12-22',
    prize: 5000000,
    spotsLeft: 12,
    totalSpots: 32,
    registered: false,
    imageUrl:
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #164e63 0%, #0f172a 100%)',
  },
  {
    id: 'tour-3',
    name: 'Relámpago F5 Bogotá',
    disciplineId: 'futbol',
    disciplineName: 'Fútbol',
    sportEmoji: '⚽',
    venueName: 'Golazo F5 Chicó',
    dateLabel: '29 Nov',
    isoDate: '2026-12-29',
    prize: 2500000,
    spotsLeft: 3,
    totalSpots: 16,
    registered: false,
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #14532d 0%, #0f172a 100%)',
  },
  {
    id: 'tour-4',
    name: 'Copa Squash Chapinero',
    disciplineId: 'squash',
    disciplineName: 'Squash',
    sportEmoji: '🟡',
    venueName: 'Club Chapinero Sport',
    dateLabel: '06 Dic',
    isoDate: '2027-01-06',
    prize: 1800000,
    spotsLeft: 0,
    totalSpots: 16,
    registered: false,
    imageUrl:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=700&q=80',
    fallbackGradient: 'linear-gradient(135deg, #7c2d12 0%, #0f172a 100%)',
  },
];

const DISCIPLINE_MEDIA: Record<
  string,
  { emoji: string; imageUrl: string; gradient: string }
> = {
  tenis: {
    emoji: '🎾',
    imageUrl:
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=700&q=80',
    gradient: 'linear-gradient(135deg, #164e63 0%, #0f172a 100%)',
  },
  padel: {
    emoji: '🏓',
    imageUrl:
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=700&q=80',
    gradient: 'linear-gradient(135deg, #065f46 0%, #0f172a 100%)',
  },
  futbol: {
    emoji: '⚽',
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
    gradient: 'linear-gradient(135deg, #14532d 0%, #0f172a 100%)',
  },
  squash: {
    emoji: '🟡',
    imageUrl:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=700&q=80',
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #0f172a 100%)',
  },
  voleibol: {
    emoji: '🏐',
    imageUrl:
      'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=700&q=80',
    gradient: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
  },
};

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const months = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];
  const monthIdx = Number(parts[1]) - 1;
  const monthLabel = months[monthIdx] ?? parts[1];
  return `${parts[2]} ${monthLabel}`;
}

@Injectable({
  providedIn: 'root',
})
export class CommunityService {
  private readonly _openMatches = signal<OpenMatch[]>(INITIAL_MATCHES);
  private readonly _tournaments = signal<Tournament[]>(INITIAL_TOURNAMENTS);

  readonly openMatches = this._openMatches.asReadonly();
  readonly tournaments = this._tournaments.asReadonly();

  joinMatch(matchId: string): boolean {
    const target = this._openMatches().find((item) => item.id === matchId);
    if (!target || target.joined || target.spotsLeft <= 0) {
      return false;
    }
    this._openMatches.update((list) =>
      list.map((item) =>
        item.id === matchId
          ? {
              ...item,
              joined: true,
              spotsLeft: Math.max(0, item.spotsLeft - 1),
            }
          : item,
      ),
    );
    return true;
  }

  registerTournament(tournamentId: string): boolean {
    const target = this._tournaments().find((item) => item.id === tournamentId);
    if (!target || target.registered || target.spotsLeft <= 0) {
      return false;
    }
    this._tournaments.update((list) =>
      list.map((item) =>
        item.id === tournamentId
          ? {
              ...item,
              registered: true,
              spotsLeft: Math.max(0, item.spotsLeft - 1),
            }
          : item,
      ),
    );
    return true;
  }

  createTournament(input: {
    name: string;
    disciplineId: string;
    disciplineName: string;
    isoDate: string;
    venueName: string;
    prize: number;
    spots: number;
  }): Tournament {
    const media = DISCIPLINE_MEDIA[input.disciplineId] ?? {
      emoji: '🏆',
      imageUrl:
        'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80',
      gradient: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
    };

    const created: Tournament = {
      id: `tour-${Date.now()}`,
      name: input.name.trim(),
      disciplineId: input.disciplineId,
      disciplineName: input.disciplineName,
      sportEmoji: media.emoji,
      venueName: input.venueName.trim(),
      dateLabel: formatShortDate(input.isoDate),
      isoDate: input.isoDate,
      prize: Number(input.prize),
      spotsLeft: Number(input.spots),
      totalSpots: Number(input.spots),
      registered: false,
      imageUrl: media.imageUrl,
      fallbackGradient: media.gradient,
    };

    this._tournaments.update((list) => [created, ...list]);
    return created;
  }
}
