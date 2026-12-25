import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.operationType) {
        readable = `Firestore ${parsed.operationType} failed on ${parsed.path || 'database'}: ${parsed.error || 'Permission denied'}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cabinet text-ivory flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-cabinet-surface border border-cabinet-border rounded-xl p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-lg bg-ticket/15 text-ticket flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">Something hit a snag</h1>
            <p className="text-sm text-ivory-muted mb-6 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-marquee text-cabinet font-semibold text-sm hover:bg-marquee-hover transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reload Reel Quest
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
