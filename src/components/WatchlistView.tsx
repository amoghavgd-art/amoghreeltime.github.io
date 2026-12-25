import { Film, LogIn } from 'lucide-react';
import type { User } from 'firebase/auth';
import { MovieCard } from './MovieCard';
import type { WatchlistItem } from '../types';

interface WatchlistViewProps {
  user: User | null;
  items: WatchlistItem[];
  loading: boolean;
  mutatingIds: Set<string>;
  onRemove: (movieId: string) => void;
  onSignIn: () => void;
  onBrowseDiscover: () => void;
}

export function WatchlistView({
  user,
  items,
  loading,
  mutatingIds,
  onRemove,
  onSignIn,
  onBrowseDiscover,
}: WatchlistViewProps) {
  if (!user) {
    return (
      <section className="max-w-2xl mx-auto text-center py-16 px-6 rounded-xl bg-cabinet-surface border border-cabinet-border">
        <Film className="w-10 h-10 text-marquee mx-auto mb-4" aria-hidden="true" />
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ivory">
          Keep your personal watchlist
        </h2>
        <p className="text-sm sm:text-base text-ivory-muted mt-3 leading-relaxed">
          Sign in with Google to save your favorite movie picks to Cloud Firestore and revisit them across sessions.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-marquee text-cabinet text-sm font-semibold hover:bg-marquee-hover transition-colors arcade-cta-shadow cursor-pointer"
        >
          <LogIn className="w-4 h-4" aria-hidden="true" />
          Sign in with Google
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Saved watchlist" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-cabinet-border pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ivory">
            Your Watchlist
          </h2>
          <p className="text-sm text-ivory-muted mt-1 font-mono tabular-nums">
            {loading ? 'Loading saved reels...' : `${items.length} ${items.length === 1 ? 'movie' : 'movies'} saved`}
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseDiscover}
          className="text-sm font-semibold text-marquee hover:text-marquee-hover underline underline-offset-4 transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          Summon more picks
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[420px] rounded-xl bg-cabinet-surface border border-cabinet-border animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="max-w-xl mx-auto text-center py-14 px-6 rounded-xl bg-cabinet-surface border border-cabinet-border">
          <p className="font-display text-xl font-bold text-ivory">No movies saved yet</p>
          <p className="text-sm text-ivory-muted mt-2 leading-relaxed">
            Pick three moods on the Discover screen, summon a trio of recommendations, and bookmark the ones worth watching.
          </p>
          <button
            type="button"
            onClick={onBrowseDiscover}
            className="mt-5 px-5 py-2.5 rounded-lg bg-marquee text-cabinet text-sm font-semibold hover:bg-marquee-hover transition-colors cursor-pointer"
          >
            Back to Discover
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {items.map((item, idx) => (
            <MovieCard
              key={item.id}
              movie={item}
              rankIndex={idx}
              isSaved={true}
              isMutating={mutatingIds.has(item.id)}
              mode="watchlist"
              savedMoods={item.moods}
              customVibe={item.customVibe}
              onRemove={onRemove}
            />
          ))}
        </div>
      )}
    </section>
  );
}
