import heroArcadeCinema from '../assets/images/hero_arcade_cinema_1798205174668.jpg';
import cardPosterCozy from '../assets/images/card_poster_cozy_1798205175898.jpg';
import cardPosterNoir from '../assets/images/card_poster_noir_1798205176291.jpg';
import cardPosterScifi from '../assets/images/card_poster_scifi_1798205174993.jpg';
import type { PosterStyle } from '../types';

export const HERO_BANNER_SRC = heroArcadeCinema;

export const POSTER_ASSETS: Record<PosterStyle, string> = {
  noir: cardPosterNoir,
  scifi: cardPosterScifi,
  cozy: cardPosterCozy,
};

export const POSTER_LABELS: Record<PosterStyle, string> = {
  noir: 'Midnight Noir Reel',
  scifi: 'Horizon Sci-Fi Reel',
  cozy: 'Rainy Attic Reel',
};

export interface MoodOption {
  id: string;
  label: string;
  description: string;
  accent: 'marquee' | 'ticket' | 'phosphor';
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'mind-bending', label: 'Mind-bending', description: 'Puzzle-box realities', accent: 'marquee' },
  { id: 'cozy-rainy-night', label: 'Cozy Rainy Night', description: 'Warm lamps & comfort', accent: 'phosphor' },
  { id: '90s-nostalgia', label: '90s Nostalgia', description: 'VHS tape energy', accent: 'ticket' },
  { id: 'plot-twist', label: 'Plot Twist', description: 'Jaw on the carpet', accent: 'ticket' },
  { id: 'neon-heist', label: 'Neon Heist', description: 'High-stakes capers', accent: 'marquee' },
  { id: 'feel-good-classic', label: 'Feel-Good Classic', description: 'Pure crowd-pleaser', accent: 'phosphor' },
  { id: 'slow-burn-mystery', label: 'Slow-Burn Mystery', description: 'Clues after dark', accent: 'marquee' },
  { id: 'road-trip-chaos', label: 'Road Trip Chaos', description: 'Detours & mayhem', accent: 'ticket' },
  { id: 'time-travel', label: 'Time Travel', description: 'Loops & paradoxes', accent: 'marquee' },
  { id: 'found-family', label: 'Found Family', description: 'Heart & misfits', accent: 'phosphor' },
  { id: 'midnight-cult', label: 'Midnight Cult', description: 'Weird & unforgettable', accent: 'ticket' },
  { id: 'edge-of-seat', label: 'Edge-of-Seat Thriller', description: 'Zero pause buttons', accent: 'ticket' },
];

export const MAX_MOODS = 3;
export const MAX_CUSTOM_VIBE_LENGTH = 200;

export function slugifyMovieId(title: string, year: number): string {
  const base = `${title}-${year}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 108);
  return base || `movie-${year}`;
}

export function normalizePosterStyle(raw: unknown, index: number): PosterStyle {
  if (raw === 'noir' || raw === 'scifi' || raw === 'cozy') {
    return raw;
  }
  const fallbacks: PosterStyle[] = ['noir', 'scifi', 'cozy'];
  return fallbacks[index % fallbacks.length];
}
