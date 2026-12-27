// Shared compact top bar used inside each mini-game.

import React from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { playButtonTap } from '../utils/sound';

interface GameHeaderProps {
  title: string;
  hint: string;
  statLabel: string;
  statValue: string | number;
  secondaryLabel?: string;
  secondaryValue?: string | number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
}

export function GameHeader({
  title,
  hint,
  statLabel,
  statValue,
  secondaryLabel,
  secondaryValue,
  muted,
  onToggleMute,
  onBack,
}: GameHeaderProps) {
  return (
    <header className="relative z-10 w-full max-w-4xl mx-auto px-4 pt-5 pb-3">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            playButtonTap();
            onBack();
          }}
          className="arcade-btn arcade-btn-ghost gold-shimmer inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <ArrowLeft className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span>Back to Hub</span>
        </button>

        <div className="flex items-center gap-3.5 shrink-0">
          <div className="flex items-center gap-3 rounded-lg border border-amber-300/25 bg-[#1a103b]/90 px-3.5 py-2 text-sm tabular-nums text-cream-muted whitespace-nowrap">
            {secondaryLabel !== undefined && secondaryValue !== undefined && (
              <>
                <span>
                  {secondaryLabel}: <strong className="font-semibold text-cream">{secondaryValue}</strong>
                </span>
                <span aria-hidden="true" className="text-amber-300/40">
                  ·
                </span>
              </>
            )}
            <span>
              {statLabel}: <strong className="font-semibold text-amber-300">{statValue}</strong>
            </span>
          </div>

          <button
            type="button"
            data-mute-toggle
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="arcade-btn arcade-btn-ghost inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg text-amber-200 shrink-0"
          >
            {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="mt-4 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-cream animate-title-glow">
          {title}
        </h1>
        <p className="mt-1 text-sm text-cream-muted">{hint}</p>
      </div>
    </header>
  );
}
