import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { app, FIREBASE_CONSOLE_AI_URL } from '../firebase';
import { normalizePosterStyle, slugifyMovieId } from '../data/moods';
import type { MovieRecommendation, SetupAlert } from '../types';

const movieSchema = Schema.object({
  properties: {
    title: Schema.string({
      description: 'Official movie title',
    }),
    year: Schema.integer({
      description: 'Theatrical release year between 1920 and 2026',
    }),
    oneLinePitch: Schema.string({
      description: 'Punchy, spoiler-free one-sentence hook (max 160 characters)',
    }),
    whyItFits: Schema.string({
      description: 'Short explanation tying this movie directly to the selected moods and custom vibe (max 240 characters)',
    }),
    matchScore: Schema.integer({
      description: 'Fun match score percentage between 82 and 99',
    }),
    posterStyle: Schema.enumString({
      enum: ['noir', 'scifi', 'cozy'],
      description:
        'Closest illustrated poster style: noir (thriller, crime, mystery, heist), scifi (sci-fi, time travel, mind-bending, adventure), or cozy (warm, nostalgic, drama, comedy, comfort)',
    }),
  },
});

const recommendationsSchema = Schema.object({
  properties: {
    recommendations: Schema.array({
      description: 'Exactly 3 distinct movie recommendations',
      items: movieSchema,
      minItems: 3,
      maxItems: 3,
    }),
  },
});

function clampText(value: unknown, fallback: string, maxLen: number): string {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) return fallback;
  return str.slice(0, maxLen);
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeRecommendations(
  rawList: unknown[],
  cleanMoods: string[],
): MovieRecommendation[] {
  const seenIds = new Set<string>();
  const normalized: MovieRecommendation[] = [];

  for (let i = 0; i < rawList.length && normalized.length < 3; i++) {
    const rawItem = (rawList[i] ?? {}) as Record<string, unknown>;
    const title = clampText(rawItem.title, `Mystery Feature ${i + 1}`, 160);
    const year = clampInt(rawItem.year, 1995, 1888, 2035);
    let id = slugifyMovieId(title, year);
    if (seenIds.has(id)) {
      id = `${id}-${i + 1}`.slice(0, 120);
    }
    seenIds.add(id);

    normalized.push({
      id,
      title,
      year,
      oneLinePitch: clampText(
        rawItem.oneLinePitch,
        'A memorable late-night pick tuned to your exact vibe.',
        280,
      ),
      whyItFits: clampText(
        rawItem.whyItFits,
        `Blends ${cleanMoods.join(', ')} into a satisfying watch.`,
        420,
      ),
      matchScore: clampInt(rawItem.matchScore, 92 - i * 3, 1, 100),
      posterStyle: normalizePosterStyle(rawItem.posterStyle, i),
    });
  }

  return normalized;
}

export function classifyAiError(error: unknown): SetupAlert {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('quota') || lower.includes('429') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return {
      kind: 'quota',
      title: 'AI quota reached for now',
      message:
        'The Gemini model hit a temporary rate or quota limit. Wait a minute and try summoning another trio of picks.',
      details: raw,
    };
  }

  if (
    lower.includes('firebaseai') ||
    lower.includes('ai-logic') ||
    lower.includes('ai logic') ||
    lower.includes('has not been used in project') ||
    lower.includes('is disabled') ||
    lower.includes('api not enabled') ||
    lower.includes('firebasevertexai') ||
    lower.includes('api_key_service_blocked') ||
    lower.includes('not enabled') ||
    lower.includes('access_denied')
  ) {
    return {
      kind: 'ai',
      title: 'Firebase AI Logic is not enabled yet',
      message:
        'Enable the Gemini Developer API under Firebase AI Logic in your Firebase Console to summon live movie recommendations on static hosts.',
      details: raw,
      consoleUrl: FIREBASE_CONSOLE_AI_URL,
      consoleLabel: 'Open Firebase AI Logic',
    };
  }

  if (lower.includes('app-check') || lower.includes('app check') || lower.includes('unauthorized')) {
    return {
      kind: 'ai',
      title: 'Firebase AI Logic access blocked',
      message:
        'App Check or domain restrictions may be blocking requests from this origin. Verify your Firebase AI Logic settings and authorized domains.',
      details: raw,
      consoleUrl: FIREBASE_CONSOLE_AI_URL,
      consoleLabel: 'Check AI Logic Settings',
    };
  }

  return {
    kind: 'ai',
    title: 'Could not summon movie picks',
    message:
      'Something went wrong while generating recommendations. Check your connection and try again.',
    details: raw,
    consoleUrl: FIREBASE_CONSOLE_AI_URL,
    consoleLabel: 'Open Firebase AI Logic',
  };
}

async function summonViaServerApi(
  moods: string[],
  customVibe: string,
  excludeTitles: string[],
): Promise<{ ok: true; picks: MovieRecommendation[] } | { ok: false; unavailable: boolean; error?: string }> {
  try {
    const response = await fetch('./api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moods, customVibe, excludeTitles }),
    });

    if (response.status === 404 || response.status === 405) {
      return { ok: false, unavailable: true };
    }

    const data = (await response.json().catch(() => ({}))) as {
      recommendations?: unknown[];
      error?: string;
    };

    if (!response.ok) {
      return {
        ok: false,
        unavailable: false,
        error: data.error || `Server error (${response.status})`,
      };
    }

    if (!Array.isArray(data.recommendations) || data.recommendations.length === 0) {
      return { ok: false, unavailable: false, error: 'The server returned no movie recommendations.' };
    }

    return { ok: true, picks: normalizeRecommendations(data.recommendations, moods) };
  } catch {
    // Likely running on a static host (such as GitHub Pages) with no backend endpoint.
    return { ok: false, unavailable: true };
  }
}

async function summonViaFirebaseAi(
  moods: string[],
  customVibe: string,
  excludeTitles: string[],
): Promise<MovieRecommendation[]> {
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: recommendationsSchema,
      temperature: 0.9,
    },
  });

  const avoidClause =
    excludeTitles.length > 0
      ? `Avoid repeating these movies already shown: ${excludeTitles.slice(-12).join(', ')}.`
      : '';

  const prompt = [
    'You are Reel Quest, a witty retro neighborhood video-store clerk curating a late-night double-plus-one feature.',
    `Selected moods (${moods.length}): ${moods.join(', ')}.`,
    customVibe ? `User custom vibe note: "${customVibe}".` : 'No custom vibe note provided.',
    avoidClause,
    'Pick exactly 3 real, well-crafted, distinct films (mix classics, gems, or acclaimed favorites) that fit the mood trio brilliantly.',
    'Vary the posterStyle across noir, scifi, and cozy when fitting.',
    'Keep oneLinePitch punchy and completely spoiler-free. Keep whyItFits concrete and specific to the chosen moods.',
    'Return ONLY JSON matching the provided schema.',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const parsed = JSON.parse(text) as { recommendations?: unknown[] };

  if (!parsed || !Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
    throw new Error('The AI response did not include movie recommendations.');
  }

  return normalizeRecommendations(parsed.recommendations, moods);
}

export async function summonMovieRecommendations(
  moods: string[],
  customVibe: string,
  excludeTitles: string[] = [],
): Promise<MovieRecommendation[]> {
  const cleanMoods = moods.slice(0, 3);
  const cleanVibe = customVibe.trim().slice(0, 200);

  const serverResult = await summonViaServerApi(cleanMoods, cleanVibe, excludeTitles);
  if (serverResult.ok) {
    return serverResult.picks;
  }

  if (!serverResult.unavailable) {
    throw new Error(serverResult.error || 'Could not generate movie recommendations.');
  }

  // Static host path (e.g., GitHub Pages): call Gemini directly via Firebase AI Logic.
  return summonViaFirebaseAi(cleanMoods, cleanVibe, excludeTitles);
}
