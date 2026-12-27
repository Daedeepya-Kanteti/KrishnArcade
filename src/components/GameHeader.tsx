// Shared compact top bar used inside each mini-game.

import React from 'react';
import { ArrowLeft, Grid3X3, Volume2, VolumeX } from 'lucide-react';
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
  onOpenLevels?: () => void;
  compact?: boolean;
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
  onOpenLevels,
  compact = false,
}: GameHeaderProps) {
  if (compact) {
    return (
      <header className="relative z-10 w-full bg-[#0e0824]/92 border-b border-amber-300/20 px-3 sm:px-5 py-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onBack();
              }}
              className="arcade-btn arcade-btn-ghost gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300" aria-hidden="true" />
              <span className="hidden md:inline">Back to Hub</span>
              <span className="md:hidden">Hub</span>
            </button>

            <div className="min-w-0 leading-tight">
              <h1 className="font-display text-sm sm:text-base md:text-lg font-bold tracking-wider text-amber-100 truncate">
                {title}
              </h1>
              <p className="hidden sm:block text-[11px] text-cream-muted/85 truncate max-w-[340px] lg:max-w-[460px]">
                {hint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {onOpenLevels && (
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLevels();
                }}
                aria-label="Select level"
                title="Select level"
                className="arcade-btn arcade-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 whitespace-nowrap shrink-0 min-h-[36px]"
              >
                <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Levels</span>
              </button>
            )}

            <div className="flex items-center gap-2 sm:gap-2.5 rounded-lg border border-amber-300/25 bg-[#1a103b]/95 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs tabular-nums text-cream-muted whitespace-nowrap min-h-[36px]">
              {secondaryLabel !== undefined && secondaryValue !== undefined && (
                <>
                  <span>
                    {secondaryLabel}:{' '}
                    <strong className="font-semibold text-cream">{secondaryValue}</strong>
                  </span>
                  <span aria-hidden="true" className="text-amber-300/40">
                    ·
                  </span>
                </>
              )}
              <span>
                {statLabel}:{' '}
                <strong className="font-semibold text-amber-300">{statValue}</strong>
              </span>
            </div>

            <button
              type="button"
              data-mute-toggle
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="arcade-btn arcade-btn-ghost inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg text-amber-200 shrink-0"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="relative z-10 w-full max-w-4xl mx-auto px-4 pt-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            playButtonTap();
            onBack();
          }}
          className="arcade-btn arcade-btn-ghost gold-shimmer inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <ArrowLeft className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span className="hidden sm:inline">Back to Hub</span>
          <span className="sm:hidden">Hub</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {onOpenLevels && (
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onOpenLevels();
              }}
              aria-label="Select level"
              title="Select level"
              className="arcade-btn arcade-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-amber-200 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Levels</span>
            </button>
          )}

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-lg border border-amber-300/25 bg-[#1a103b]/92 px-3 sm:px-3.5 py-2 text-xs sm:text-sm tabular-nums text-cream-muted whitespace-nowrap">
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
            className="arcade-btn arcade-btn-ghost inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg text-amber-200 shrink-0"
          >
            {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="mt-3 sm:mt-4 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-cream animate-title-glow">
          {title}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-cream-muted">{hint}</p>
      </div>
    </header>
  );
}
