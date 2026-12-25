import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Check, Clapperboard, Loader2, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import {
  auth,
  FIREBASE_CONSOLE_AUTH_URL,
  googleProvider,
  testConnection,
} from './firebase';
import {
  HERO_BANNER_SRC,
  MAX_CUSTOM_VIBE_LENGTH,
  MAX_MOODS,
  MOOD_OPTIONS,
} from './data/moods';
import { classifyAiError, summonMovieRecommendations } from './services/aiRecommender';
import {
  classifyFirestoreError,
  deleteMovieFromWatchlist,
  saveMovieToWatchlist,
  subscribeToWatchlist,
} from './services/watchlistService';
import {
  playChipToggle,
  playRemoveBlip,
  playSaveChime,
  playSummonStart,
  playSummonSuccess,
} from './services/soundEffects';
import { Header } from './components/Header';
import { MovieCard } from './components/MovieCard';
import { SetupBanner } from './components/SetupBanner';
import { WatchlistView } from './components/WatchlistView';
import type { AppView, MovieRecommendation, SetupAlert, WatchlistItem } from './types';

const DEFAULT_MOODS = ['Mind-bending', 'Cozy Rainy Night', 'Plot Twist'];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeView, setActiveView] = useState<AppView>('discover');
  const [selectedMoods, setSelectedMoods] = useState<string[]>(DEFAULT_MOODS);
  const [customVibe, setCustomVibe] = useState('');
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('reelquest_muted') === '1';
    } catch {
      return false;
    }
  });

  const [recommendations, setRecommendations] = useState<MovieRecommendation[]>([]);
  const [lastSummonedMoods, setLastSummonedMoods] = useState<string[]>([]);
  const [lastSummonedVibe, setLastSummonedVibe] = useState('');
  const [seenTitles, setSeenTitles] = useState<string[]>([]);
  const [summoning, setSummoning] = useState(false);

  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [mutatingIds, setMutatingIds] = useState<Set<string>>(new Set());

  const [alert, setAlert] = useState<SetupAlert | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => {
      unsub();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const uid = user?.uid;
    if (!uid) {
      setWatchlist([]);
      setWatchlistLoading(false);
      return;
    }

    setWatchlistLoading(true);
    const unsubscribe = subscribeToWatchlist(
      uid,
      (items) => {
        setWatchlist(items);
        setWatchlistLoading(false);
      },
      (errAlert) => {
        setWatchlistLoading(false);
        setAlert(errAlert);
      },
    );
    return unsubscribe;
  }, [authReady, user?.uid]);

  const savedIdSet = useMemo(() => new Set(watchlist.map((item) => item.id)), [watchlist]);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('reelquest_muted', next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAlert(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!msg.includes('auth/popup-closed-by-user') && !msg.includes('auth/cancelled-popup-request')) {
        setAlert({
          kind: 'auth',
          title: 'Google Sign-In could not complete',
          message:
            'Make sure Google Sign-In is enabled in Firebase Authentication and your site origin is listed under Authorized domains.',
          details: msg,
          consoleUrl: FIREBASE_CONSOLE_AUTH_URL,
          consoleLabel: 'Open Authentication Settings',
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast('Signed out');
      if (activeView === 'watchlist') {
        setActiveView('discover');
      }
    } catch (error) {
      setAlert({
        kind: 'auth',
        title: 'Sign out failed',
        message: 'Please try signing out again.',
        details: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleToggleMood = (label: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(label)) {
        playChipToggle(false, muted);
        return prev.filter((item) => item !== label);
      }
      if (prev.length >= MAX_MOODS) {
        playChipToggle(true, muted);
        showToast('Replacing your oldest mood pick');
        return [...prev.slice(1), label];
      }
      playChipToggle(true, muted);
      return [...prev, label];
    });
  };

  const handleSurpriseMe = () => {
    const pool = [...MOOD_OPTIONS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const next = pool.slice(0, MAX_MOODS).map((item) => item.label);
    setSelectedMoods(next);
    playChipToggle(true, muted);
    showToast('Loaded 3 random moods');
  };

  const handleClearMoods = () => {
    setSelectedMoods([]);
    setCustomVibe('');
    playRemoveBlip(muted);
  };

  const handleSummon = async () => {
    if (selectedMoods.length < MAX_MOODS) {
      showToast(`Pick ${MAX_MOODS - selectedMoods.length} more mood${MAX_MOODS - selectedMoods.length === 1 ? '' : 's'} first`);
      return;
    }

    setSummoning(true);
    setAlert(null);
    playSummonStart(muted);

    try {
      const picks = await summonMovieRecommendations(selectedMoods, customVibe, seenTitles);
      setRecommendations(picks);
      setLastSummonedMoods([...selectedMoods]);
      setLastSummonedVibe(customVibe.trim());
      setSeenTitles((prev) => [...prev, ...picks.map((p) => p.title)].slice(-18));
      playSummonSuccess(muted);
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (error) {
      setAlert(classifyAiError(error));
    } finally {
      setSummoning(false);
    }
  };

  const setMutating = (movieId: string, active: boolean) => {
    setMutatingIds((prev) => {
      const next = new Set(prev);
      if (active) next.add(movieId);
      else next.delete(movieId);
      return next;
    });
  };

  const handleSaveMovie = async (movie: MovieRecommendation) => {
    if (!user) {
      showToast('Sign in with Google to save movies');
      await handleSignIn();
      return;
    }
    setMutating(movie.id, true);
    setAlert(null);
    try {
      const moodsForSave = lastSummonedMoods.length > 0 ? lastSummonedMoods : selectedMoods;
      await saveMovieToWatchlist(user.uid, movie, moodsForSave, lastSummonedVibe);
      playSaveChime(muted);
      showToast(`Saved "${movie.title}" to Watchlist`);
    } catch (error) {
      setAlert(classifyFirestoreError(error, 'save this movie to your watchlist'));
    } finally {
      setMutating(movie.id, false);
    }
  };

  const handleRemoveMovie = async (movieId: string) => {
    if (!user) return;
    setMutating(movieId, true);
    setAlert(null);
    try {
      await deleteMovieFromWatchlist(user.uid, movieId);
      playRemoveBlip(muted);
      showToast('Removed from Watchlist');
    } catch (error) {
      setAlert(classifyFirestoreError(error, 'delete this movie from your watchlist'));
    } finally {
      setMutating(movieId, false);
    }
  };

  const canSummon = selectedMoods.length === MAX_MOODS && !summoning;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet text-ivory">
      <Header
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        activeView={activeView}
        watchlistCount={watchlist.length}
        onChangeView={setActiveView}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {alert && <SetupBanner alert={alert} onDismiss={() => setAlert(null)} />}

        {activeView === 'discover' ? (
          <>
            {/* Retro Cinema Arcade Hero Banner */}
            <section className="relative overflow-hidden rounded-2xl border border-cabinet-border bg-cabinet-surface min-h-[240px] sm:min-h-[270px] flex items-end">
              {!heroFailed && (
                <img
                  src={HERO_BANNER_SRC}
                  alt="Vintage cinema lounge and wooden arcade cabinet"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-cabinet/95 via-cabinet/80 to-cabinet/25"
              />
              <div aria-hidden="true" className="absolute inset-0 retro-scanlines pointer-events-none opacity-40" />

              <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-xl">
                  <p className="text-xs font-mono tracking-wide text-marquee mb-2">
                    Late-Night Feature Selector
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-ivory">
                    Pick three moods. Roll three reels.
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-ivory/85 leading-relaxed max-w-lg">
                    Dial in tonight&apos;s mood trio, toss in an optional vibe note, and let Gemini pull three curated movies straight off the shelf.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute arcade sounds' : 'Mute arcade sounds'}
                  title={muted ? 'Unmute arcade sounds' : 'Mute arcade sounds'}
                  className="self-start md:self-end inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cabinet/80 border border-cabinet-border text-xs font-medium text-ivory-muted hover:text-ivory hover:border-marquee/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {muted ? (
                    <>
                      <VolumeX className="w-4 h-4" aria-hidden="true" />
                      <span>Sound Off</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-marquee" aria-hidden="true" />
                      <span>Sound On</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Mood Selection Deck */}
            <section
              aria-label="Mood selector"
              className="rounded-2xl bg-cabinet-surface border border-cabinet-border p-5 sm:p-8 space-y-6 arcade-ticket-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cabinet-border pb-4">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ivory">
                    01. Choose 3 Moods
                  </h2>
                  <p className="text-sm text-ivory-muted mt-0.5 font-mono tabular-nums">
                    {selectedMoods.length} / {MAX_MOODS} selected
                    {selectedMoods.length > 0 && ` · ${selectedMoods.join(' · ')}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSurpriseMe}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cabinet-elevated border border-cabinet-border text-xs font-semibold text-ivory hover:border-marquee hover:text-marquee transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                    Surprise Me
                  </button>
                  <button
                    type="button"
                    onClick={handleClearMoods}
                    disabled={selectedMoods.length === 0 && customVibe.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cabinet-elevated border border-cabinet-border text-xs font-semibold text-ivory-muted hover:text-ivory transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Interactive Mood Chips Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {MOOD_OPTIONS.map((mood) => {
                  const active = selectedMoods.includes(mood.label);
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleToggleMood(mood.label)}
                      className={`group text-left min-h-[56px] px-4 py-3 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-marquee text-cabinet border-marquee font-semibold shadow-sm'
                          : 'bg-cabinet-elevated/70 text-ivory border-cabinet-border hover:border-marquee/60 hover:bg-cabinet-elevated'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight truncate">
                          {mood.label}
                        </span>
                        <span
                          className={`block text-xs mt-1 truncate ${
                            active ? 'text-cabinet/80' : 'text-ivory-muted'
                          }`}
                        >
                          {mood.description}
                        </span>
                      </span>
                      {active && (
                        <Check className="w-4 h-4 shrink-0 mt-0.5 text-cabinet" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom Vibe Input + Summon Action */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end pt-2 border-t border-cabinet-border">
                <div className="lg:col-span-8">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor="custom-vibe"
                      className="font-display text-base font-bold text-ivory"
                    >
                      02. Custom Vibe <span className="text-ivory-muted font-sans font-normal text-sm">(optional)</span>
                    </label>
                    <span className="font-mono text-xs tabular-nums text-ivory-muted">
                      {customVibe.length}/{MAX_CUSTOM_VIBE_LENGTH}
                    </span>
                  </div>
                  <input
                    id="custom-vibe"
                    type="text"
                    value={customVibe}
                    maxLength={MAX_CUSTOM_VIBE_LENGTH}
                    onChange={(e) => setCustomVibe(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canSummon) {
                        void handleSummon();
                      }
                    }}
                    placeholder="e.g., neon diner at 2 AM, clever banter, killer synth soundtrack..."
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-cabinet border border-cabinet-border text-sm text-ivory placeholder:text-ivory-muted/60 focus:border-marquee transition-colors"
                  />
                </div>

                <div className="lg:col-span-4">
                  <button
                    type="button"
                    disabled={!canSummon}
                    onClick={() => void handleSummon()}
                    className="w-full min-h-[46px] px-6 py-2.5 rounded-lg bg-marquee text-cabinet font-display text-base font-bold hover:bg-marquee-hover transition-all arcade-cta-shadow inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                  >
                    {summoning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Summoning Picks...</span>
                      </>
                    ) : (
                      <>
                        <Clapperboard className="w-4 h-4" aria-hidden="true" />
                        <span>Summon 3 Picks</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Recommendations Results */}
            <section ref={resultsRef} aria-label="Movie recommendations" className="space-y-5">
              {summoning ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-cabinet-border pb-3">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-ivory">
                      Spinning the reels...
                    </h2>
                    <span className="font-mono text-xs text-marquee">Curating with Gemini</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-cabinet-surface border border-cabinet-border overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-cabinet-elevated" />
                        <div className="p-5 space-y-3">
                          <div className="h-3 w-28 rounded bg-cabinet-elevated" />
                          <div className="h-6 w-3/4 rounded bg-cabinet-elevated" />
                          <div className="h-1.5 w-full rounded bg-cabinet-elevated" />
                          <div className="h-4 w-full rounded bg-cabinet-elevated" />
                          <div className="h-4 w-5/6 rounded bg-cabinet-elevated" />
                          <div className="h-10 w-full rounded-lg bg-cabinet-elevated mt-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : recommendations.length > 0 ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-cabinet-border pb-3">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ivory">
                        Tonight&apos;s Triple Feature
                      </h2>
                      <p className="text-sm text-ivory-muted mt-0.5">
                        {lastSummonedMoods.join(' · ')}
                        {lastSummonedVibe ? ` — "${lastSummonedVibe}"` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSummon()}
                      disabled={!canSummon}
                      className="text-sm font-semibold text-marquee hover:text-marquee-hover underline underline-offset-4 transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Roll 3 more
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                    {recommendations.map((movie, idx) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        rankIndex={idx}
                        isSaved={savedIdSet.has(movie.id)}
                        isMutating={mutatingIds.has(movie.id)}
                        mode="discover"
                        onSave={(m) => void handleSaveMovie(m)}
                        onRemove={(id) => void handleRemoveMovie(id)}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-cabinet-border bg-cabinet-surface/40 px-6 py-12 text-center">
                  <Clapperboard className="w-8 h-8 text-ivory-muted mx-auto mb-3" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-ivory">
                    Ready when you are
                  </h2>
                  <p className="text-sm text-ivory-muted mt-1 max-w-md mx-auto">
                    Select three moods above and hit Summon 3 Picks to get a tailored triple feature powered by Firebase AI Logic.
                  </p>
                </div>
              )}
            </section>
          </>
        ) : (
          <WatchlistView
            user={user}
            items={watchlist}
            loading={watchlistLoading}
            mutatingIds={mutatingIds}
            onRemove={(id) => void handleRemoveMovie(id)}
            onSignIn={() => void handleSignIn()}
            onBrowseDiscover={() => setActiveView('discover')}
          />
        )}
      </main>

      <footer className="border-t border-cabinet-border mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ivory-muted">
          <span>Reel Quest — Retro-arcade movie discovery</span>
          <span>Sign in with Google to sync your personal Watchlist</span>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-lg bg-cabinet-elevated border border-marquee/40 text-sm font-medium text-ivory shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
