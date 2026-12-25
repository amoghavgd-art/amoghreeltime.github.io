import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const RECOMMENDATIONS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    recommendations: {
      type: 'array',
      description: 'Exactly 3 distinct movie recommendations.',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Official movie title.' },
          year: { type: 'integer', description: 'Theatrical release year between 1920 and 2026.' },
          oneLinePitch: {
            type: 'string',
            description: 'Punchy, spoiler-free one-sentence hook (max 160 characters).',
          },
          whyItFits: {
            type: 'string',
            description: 'Short explanation tying this movie directly to the selected moods and custom vibe (max 240 characters).',
          },
          matchScore: {
            type: 'integer',
            description: 'Fun match score percentage between 82 and 99.',
          },
          posterStyle: {
            type: 'string',
            enum: ['noir', 'scifi', 'cozy'],
            description: 'Closest illustrated poster style: noir, scifi, or cozy.',
          },
        },
        required: ['title', 'year', 'oneLinePitch', 'whyItFits', 'matchScore', 'posterStyle'],
      },
    },
  },
  required: ['recommendations'],
};

function sanitizeStringArray(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const trimmed = item.trim().slice(0, maxLen);
      if (trimmed) result.push(trimmed);
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

const app = express();
app.use(express.json({ limit: '16kb' }));

app.post('/api/recommend', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      moods?: unknown;
      customVibe?: unknown;
      excludeTitles?: unknown;
    };

    const moods = sanitizeStringArray(body.moods, 3, 60);
    if (moods.length === 0) {
      res.status(400).json({ error: 'Please select at least 1 mood.' });
      return;
    }

    const customVibe =
      typeof body.customVibe === 'string' ? body.customVibe.trim().slice(0, 200) : '';
    const excludeTitles = sanitizeStringArray(body.excludeTitles, 18, 160);

    const avoidClause =
      excludeTitles.length > 0
        ? `Avoid repeating these movies already shown: ${excludeTitles.slice(-12).join(', ')}.`
        : '';

    const prompt = [
      `Selected moods (${moods.length}): ${moods.join(', ')}.`,
      customVibe ? `User custom vibe note: "${customVibe}".` : 'No custom vibe note provided.',
      avoidClause,
      'Pick exactly 3 real, well-crafted, distinct films (mix classics, gems, or acclaimed favorites) that fit the mood trio brilliantly.',
      'Vary the posterStyle across noir (thriller, crime, mystery, heist), scifi (sci-fi, time travel, mind-bending, adventure), and cozy (warm, nostalgic, drama, comedy, comfort) when fitting.',
      'Keep oneLinePitch punchy and completely spoiler-free. Keep whyItFits concrete and specific to the chosen moods.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are Reel Quest, a witty retro neighborhood video-store clerk curating a late-night triple feature. Return strictly JSON matching the schema.',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RECOMMENDATIONS_JSON_SCHEMA,
        },
      },
      { timeout: 20000 },
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as { recommendations?: unknown[] };
    if (!parsed || !Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
      res.status(502).json({ error: 'Gemini returned an unexpected format. Please try again.' });
      return;
    }

    res.json({ recommendations: parsed.recommendations.slice(0, 3) });
  } catch (error) {
    console.error('Error in /api/recommend:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate recommendations.';
    const lower = message.toLowerCase();
    const status =
      lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')
        ? 429
        : lower.includes('403') || lower.includes('permission_denied')
          ? 403
          : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reel Quest server listening on http://localhost:${PORT}`);
  });
}

void startServer();
