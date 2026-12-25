export type PosterStyle = 'noir' | 'scifi' | 'cozy';

export interface MovieRecommendation {
  id: string;
  title: string;
  year: number;
  oneLinePitch: string;
  whyItFits: string;
  matchScore: number;
  posterStyle: PosterStyle;
}

export interface WatchlistItem extends MovieRecommendation {
  ownerId: string;
  moods: string[];
  customVibe: string;
  createdAtMs: number;
}

export interface SetupAlert {
  kind: 'ai' | 'firestore' | 'auth' | 'quota';
  title: string;
  message: string;
  details?: string;
  consoleUrl?: string;
  consoleLabel?: string;
}

export type AppView = 'discover' | 'watchlist';
