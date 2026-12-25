import { AlertCircle, ExternalLink, X } from 'lucide-react';
import type { SetupAlert } from '../types';

interface SetupBannerProps {
  alert: SetupAlert;
  onDismiss: () => void;
}

export function SetupBanner({ alert, onDismiss }: SetupBannerProps) {
  const isQuota = alert.kind === 'quota';
  const borderClass = isQuota ? 'border-marquee/50 bg-marquee/10' : 'border-ticket/50 bg-ticket/10';
  const iconClass = isQuota ? 'text-marquee' : 'text-ticket';

  return (
    <div
      role="alert"
      className={`rounded-xl border ${borderClass} p-4 sm:p-5 flex items-start gap-3.5 text-ivory`}
    >
      <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-base font-bold tracking-tight text-ivory">
            {alert.title}
          </h3>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error banner"
            className="text-ivory-muted hover:text-ivory p-1 -m-1 rounded-md transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <p className="text-sm text-ivory/90 mt-1 leading-relaxed">{alert.message}</p>
        {alert.details && (
          <p className="font-mono text-xs text-ivory-muted mt-2 break-words line-clamp-2">
            {alert.details}
          </p>
        )}
        {alert.consoleUrl && (
          <a
            href={alert.consoleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-marquee hover:text-marquee-hover underline underline-offset-4 transition-colors"
          >
            <span>{alert.consoleLabel || 'Open Firebase Console'}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
