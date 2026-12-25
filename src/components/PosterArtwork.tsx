import { useState } from 'react';
import { Film } from 'lucide-react';
import { POSTER_ASSETS, POSTER_LABELS } from '../data/moods';
import type { PosterStyle } from '../types';

interface PosterArtworkProps {
  styleKey: PosterStyle;
  title: string;
  year: number;
}

const FALLBACK_GRADIENTS: Record<PosterStyle, string> = {
  noir: 'from-[#2A2229] via-[#1C1820] to-[#0F0D12]',
  scifi: 'from-[#1B2B2D] via-[#171923] to-[#0F0D12]',
  cozy: 'from-[#2C201C] via-[#1F1824] to-[#0F0D12]',
};

export function PosterArtwork({ styleKey, title, year }: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`relative w-full aspect-[4/3] overflow-hidden bg-gradient-to-br ${FALLBACK_GRADIENTS[styleKey]}`}>
      {!imgFailed ? (
        <img
          src={POSTER_ASSETS[styleKey]}
          alt={`${POSTER_LABELS[styleKey]} artwork for ${title} (${year})`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
          <Film className="w-10 h-10 text-marquee/80 mb-2" aria-hidden="true" />
          <p className="font-display text-base font-bold text-ivory line-clamp-2">{title}</p>
          <p className="font-mono text-xs text-ivory-muted tabular-nums mt-1">{year}</p>
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-cabinet-surface via-cabinet-surface/15 to-transparent"
      />
    </div>
  );
}
