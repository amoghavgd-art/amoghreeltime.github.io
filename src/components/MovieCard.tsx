import { Bookmark, Check, Loader2, Trash2 } from 'lucide-react';
import { PosterArtwork } from './PosterArtwork';
import type { MovieRecommendation } from '../types';

interface MovieCardProps {
  movie: MovieRecommendation;
  rankIndex: number;
  isSaved: boolean;
  isMutating: boolean;
  mode: 'discover' | 'watchlist';
  savedMoods?: string[];
  customVibe?: string;
  onSave?: (movie: MovieRecommendation) => void;
  onRemove?: (movieId: string) => void;
}

export function MovieCard({
  movie,
  rankIndex,
  isSaved,
  isMutating,
  mode,
  savedMoods,
  customVibe,
  onSave,
  onRemove,
}: MovieCardProps) {
  return (
    <article className="group flex flex-col h-full rounded-xl bg-cabinet-surface border border-cabinet-border overflow-hidden arcade-ticket-shadow transition-colors hover:border-marquee/40">
      <PosterArtwork styleKey={movie.posterStyle} title={movie.title} year={movie.year} />

      <div className="flex flex-col flex-1 p-5 gap-3.5">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-ivory-muted">
          <span>
            Reel {String(rankIndex + 1).padStart(2, '0')}
            <span aria-hidden="true" className="mx-1.5 text-cabinet-border">/</span>
            {movie.year}
          </span>
          <span className="text-phosphor font-bold">{movie.matchScore}% Match</span>
        </div>

        {/* Title & horizontal match meter */}
        <div>
          <h3 className="font-display text-xl font-bold leading-snug text-ivory">
            {movie.title}
          </h3>
          <div
            className="mt-2 h-1.5 w-full rounded-full bg-cabinet overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full bg-phosphor transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(5, movie.matchScore))}%` }}
            />
          </div>
        </div>

        {/* One-line pitch */}
        <p className="text-sm font-medium text-ivory leading-relaxed">
          {movie.oneLinePitch}
        </p>

        {/* Why it fits */}
        <div className="pt-3 border-t border-cabinet-border/80 flex-1">
          <p className="text-xs font-medium text-marquee mb-1">Why it fits your vibe</p>
          <p className="text-sm text-ivory-muted leading-relaxed">{movie.whyItFits}</p>

          {mode === 'watchlist' && savedMoods && savedMoods.length > 0 && (
            <p className="mt-3 text-xs text-ivory-muted">
              {savedMoods.join(' · ')}
              {customVibe ? ` — "${customVibe}"` : ''}
            </p>
          )}
        </div>

        {/* Action row pinned cleanly to the bottom */}
        <div className="pt-2">
          {mode === 'discover' ? (
            isSaved ? (
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onRemove?.(movie.id)}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-phosphor/15 border border-phosphor/40 text-phosphor text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-ticket/15 hover:border-ticket/40 hover:text-ticket transition-colors cursor-pointer disabled:opacity-60"
                title="Click to remove from Watchlist"
              >
                {isMutating ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isMutating ? 'Updating...' : 'Saved to Watchlist'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onSave?.(movie)}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-cabinet-elevated border border-cabinet-border text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 hover:border-marquee hover:text-marquee transition-colors cursor-pointer disabled:opacity-60"
              >
                {isMutating ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isMutating ? 'Saving...' : 'Save to Watchlist'}</span>
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={isMutating}
              onClick={() => onRemove?.(movie.id)}
              className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-cabinet-elevated border border-cabinet-border text-ivory-muted text-sm font-semibold inline-flex items-center justify-center gap-2 hover:border-ticket hover:text-ticket hover:bg-ticket/10 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isMutating ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isMutating ? 'Removing...' : 'Remove from Watchlist'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
