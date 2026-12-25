import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types';

interface HeaderProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  activeView: AppView;
  watchlistCount: number;
  onChangeView: (view: AppView) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  user,
  authReady,
  authBusy,
  activeView,
  watchlistCount,
  onChangeView,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const initial = (user?.displayName || user?.email || 'P').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-cabinet-border bg-cabinet/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('discover')}
          className="font-display text-xl font-bold tracking-tight text-ivory hover:text-marquee transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reel Quest
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-5 sm:gap-7">
          <button
            type="button"
            onClick={() => onChangeView('discover')}
            className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'discover' ? 'text-marquee' : 'text-ivory-muted hover:text-ivory'
            }`}
          >
            Discover
            {activeView === 'discover' && (
              <span aria-hidden="true" className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-marquee" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeView('watchlist')}
            className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeView === 'watchlist' ? 'text-marquee' : 'text-ivory-muted hover:text-ivory'
            }`}
          >
            <span>Watchlist</span>
            {user && (
              <span className="font-mono text-xs tabular-nums text-ivory-muted">
                ({watchlistCount})
              </span>
            )}
            {activeView === 'watchlist' && (
              <span aria-hidden="true" className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-marquee" />
            )}
          </button>
        </nav>

        {/* Zone 3: Sign in with Google OR User Profile Badge */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!authReady ? (
            <div className="h-9 w-28 rounded-lg bg-cabinet-surface border border-cabinet-border animate-pulse" />
          ) : user ? (
            <div className="flex items-center gap-2.5 pl-1 pr-1.5 py-1 rounded-lg bg-cabinet-surface border border-cabinet-border">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google profile'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-md bg-marquee text-cabinet font-display font-bold text-sm flex items-center justify-center shrink-0">
                  {initial}
                </div>
              )}
              <span className="hidden sm:inline text-sm font-medium text-ivory max-w-[140px] truncate">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                aria-label="Sign out"
                title="Sign out"
                className="p-1.5 rounded-md text-ivory-muted hover:text-ivory hover:bg-cabinet-elevated transition-colors disabled:opacity-50 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-marquee text-cabinet text-sm font-semibold hover:bg-marquee-hover transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
