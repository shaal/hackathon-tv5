/**
 * Mock Persona Data
 * Simulates persona data that would come from the strategic questioning system
 */

import type { WatchHistoryEntry } from '@/types/media';
import {
  updateUserSettings,
  setUserWatchHistory,
  sendConnectionRequest,
  respondToRequest,
  getPendingRequests,
  resetSocialStore,
} from './social';

export interface MockPersona {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  allowPublicFollow: boolean;
  preferences: {
    favoriteGenres: number[];
    mood: string[];
    avoidGenres: number[];
  };
  watchHistory: WatchHistoryEntry[];
}

// TMDB Genre IDs
const GENRES = {
  ACTION: 28,
  ADVENTURE: 12,
  ANIMATION: 16,
  COMEDY: 35,
  CRIME: 80,
  DOCUMENTARY: 99,
  DRAMA: 18,
  FAMILY: 10751,
  FANTASY: 14,
  HISTORY: 36,
  HORROR: 27,
  MUSIC: 10402,
  MYSTERY: 9648,
  ROMANCE: 10749,
  SCIFI: 878,
  THRILLER: 53,
  WAR: 10752,
  WESTERN: 37,
};

// Popular TMDB movie IDs for realistic mock data
const POPULAR_MOVIES = {
  INCEPTION: 27205,
  INTERSTELLAR: 157336,
  DARK_KNIGHT: 155,
  PULP_FICTION: 680,
  FIGHT_CLUB: 550,
  MATRIX: 603,
  FORREST_GUMP: 13,
  SHAWSHANK: 278,
  GODFATHER: 238,
  PARASITE: 496243,
  DUNE: 438631,
  OPPENHEIMER: 872585,
  BARBIE: 346698,
  SPIDER_VERSE: 569094,
  EVERYTHING_EVERYWHERE: 545611,
  TOP_GUN_MAVERICK: 361743,
  AVATAR_2: 76600,
  JOHN_WICK_4: 603692,
  GUARDIANS_3: 447365,
  MARIO: 502356,
};

export const MOCK_PERSONAS: MockPersona[] = [
  {
    userId: 'persona_cinephile',
    displayName: 'Alex the Cinephile',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
    allowPublicFollow: true,
    preferences: {
      favoriteGenres: [GENRES.DRAMA, GENRES.THRILLER, GENRES.MYSTERY],
      mood: ['thoughtful', 'intense', 'artistic'],
      avoidGenres: [GENRES.HORROR],
    },
    watchHistory: [
      { contentId: POPULAR_MOVIES.INCEPTION, mediaType: 'movie', watchedAt: new Date('2024-11-01'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.PARASITE, mediaType: 'movie', watchedAt: new Date('2024-11-15'), progress: 1, rating: 10, completed: true },
      { contentId: POPULAR_MOVIES.OPPENHEIMER, mediaType: 'movie', watchedAt: new Date('2024-12-01'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.EVERYTHING_EVERYWHERE, mediaType: 'movie', watchedAt: new Date('2024-10-20'), progress: 1, rating: 8, completed: true },
      { contentId: POPULAR_MOVIES.PULP_FICTION, mediaType: 'movie', watchedAt: new Date('2024-09-15'), progress: 1, rating: 9, completed: true },
    ],
  },
  {
    userId: 'persona_action_fan',
    displayName: 'Sam Action',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sam',
    allowPublicFollow: false,
    preferences: {
      favoriteGenres: [GENRES.ACTION, GENRES.SCIFI, GENRES.ADVENTURE],
      mood: ['exciting', 'adrenaline', 'epic'],
      avoidGenres: [GENRES.ROMANCE, GENRES.DRAMA],
    },
    watchHistory: [
      { contentId: POPULAR_MOVIES.TOP_GUN_MAVERICK, mediaType: 'movie', watchedAt: new Date('2024-11-20'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.JOHN_WICK_4, mediaType: 'movie', watchedAt: new Date('2024-11-10'), progress: 1, rating: 8, completed: true },
      { contentId: POPULAR_MOVIES.MATRIX, mediaType: 'movie', watchedAt: new Date('2024-10-05'), progress: 1, rating: 10, completed: true },
      { contentId: POPULAR_MOVIES.DUNE, mediaType: 'movie', watchedAt: new Date('2024-12-02'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.AVATAR_2, mediaType: 'movie', watchedAt: new Date('2024-09-25'), progress: 1, rating: 7, completed: true },
    ],
  },
  {
    userId: 'persona_family',
    displayName: 'Family Fiona',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=fiona',
    allowPublicFollow: true,
    preferences: {
      favoriteGenres: [GENRES.FAMILY, GENRES.ANIMATION, GENRES.COMEDY],
      mood: ['fun', 'heartwarming', 'wholesome'],
      avoidGenres: [GENRES.HORROR, GENRES.THRILLER, GENRES.CRIME],
    },
    watchHistory: [
      { contentId: POPULAR_MOVIES.SPIDER_VERSE, mediaType: 'movie', watchedAt: new Date('2024-11-25'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.MARIO, mediaType: 'movie', watchedAt: new Date('2024-10-15'), progress: 1, rating: 8, completed: true },
      { contentId: POPULAR_MOVIES.GUARDIANS_3, mediaType: 'movie', watchedAt: new Date('2024-11-05'), progress: 1, rating: 8, completed: true },
      { contentId: POPULAR_MOVIES.BARBIE, mediaType: 'movie', watchedAt: new Date('2024-12-01'), progress: 1, rating: 7, completed: true },
      { contentId: POPULAR_MOVIES.FORREST_GUMP, mediaType: 'movie', watchedAt: new Date('2024-09-10'), progress: 1, rating: 9, completed: true },
    ],
  },
  {
    userId: 'persona_classic',
    displayName: 'Classic Chris',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=chris',
    allowPublicFollow: false,
    preferences: {
      favoriteGenres: [GENRES.DRAMA, GENRES.CRIME, GENRES.HISTORY],
      mood: ['nostalgic', 'timeless', 'sophisticated'],
      avoidGenres: [GENRES.ANIMATION, GENRES.SCIFI],
    },
    watchHistory: [
      { contentId: POPULAR_MOVIES.GODFATHER, mediaType: 'movie', watchedAt: new Date('2024-11-01'), progress: 1, rating: 10, completed: true },
      { contentId: POPULAR_MOVIES.SHAWSHANK, mediaType: 'movie', watchedAt: new Date('2024-10-20'), progress: 1, rating: 10, completed: true },
      { contentId: POPULAR_MOVIES.PULP_FICTION, mediaType: 'movie', watchedAt: new Date('2024-11-15'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.FIGHT_CLUB, mediaType: 'movie', watchedAt: new Date('2024-09-30'), progress: 1, rating: 8, completed: true },
      { contentId: POPULAR_MOVIES.DARK_KNIGHT, mediaType: 'movie', watchedAt: new Date('2024-12-01'), progress: 1, rating: 9, completed: true },
    ],
  },
  {
    userId: 'persona_scifi',
    displayName: 'SciFi Sarah',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
    allowPublicFollow: true,
    preferences: {
      favoriteGenres: [GENRES.SCIFI, GENRES.FANTASY, GENRES.ADVENTURE],
      mood: ['imaginative', 'futuristic', 'mind-bending'],
      avoidGenres: [GENRES.HORROR, GENRES.WAR],
    },
    watchHistory: [
      { contentId: POPULAR_MOVIES.INTERSTELLAR, mediaType: 'movie', watchedAt: new Date('2024-11-20'), progress: 1, rating: 10, completed: true },
      { contentId: POPULAR_MOVIES.DUNE, mediaType: 'movie', watchedAt: new Date('2024-12-01'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.INCEPTION, mediaType: 'movie', watchedAt: new Date('2024-10-10'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.MATRIX, mediaType: 'movie', watchedAt: new Date('2024-09-15'), progress: 1, rating: 9, completed: true },
      { contentId: POPULAR_MOVIES.EVERYTHING_EVERYWHERE, mediaType: 'movie', watchedAt: new Date('2024-11-05'), progress: 1, rating: 8, completed: true },
    ],
  },
];

export async function seedMockPersonas(): Promise<{ personas: string[]; connections: number }> {
  // Set up each persona's settings and watch history
  for (const persona of MOCK_PERSONAS) {
    await updateUserSettings(persona.userId, {
      displayName: persona.displayName,
      avatarUrl: persona.avatarUrl,
      allowPublicFollow: persona.allowPublicFollow,
    });
    await setUserWatchHistory(persona.userId, persona.watchHistory);
  }

  return {
    personas: MOCK_PERSONAS.map(p => p.userId),
    connections: 0,
  };
}

export async function seedMockConnectionsForUser(
  userId: string,
  autoApprove = true
): Promise<{ connected: string[]; pending: string[] }> {
  const connected: string[] = [];
  const pending: string[] = [];

  for (const persona of MOCK_PERSONAS) {
    try {
      const result = await sendConnectionRequest(userId, persona.userId);

      if ('connected' in result) {
        connected.push(persona.userId);
      } else {
        // Need to auto-approve if requested
        if (autoApprove) {
          const requests = await getPendingRequests(persona.userId);
          const req = requests.find(r => r.fromUserId === userId);
          if (req) {
            await respondToRequest(req.id, persona.userId, 'approve');
            connected.push(persona.userId);
          }
        } else {
          pending.push(persona.userId);
        }
      }
    } catch {
      // Already connected or other error, skip
    }
  }

  return { connected, pending };
}

export function getPersonaById(userId: string): MockPersona | undefined {
  return MOCK_PERSONAS.find(p => p.userId === userId);
}

export function getAllPersonaIds(): string[] {
  return MOCK_PERSONAS.map(p => p.userId);
}

export { resetSocialStore };
