// Shared slim top bar used inside every mini-game.
// Keeps title, username badge, level indicator, levels modal trigger,
// leaderboard button, and mute toggle neatly above the 3D scene with zero overlap.

import React from 'react';
import { ArrowLeft, Bell, BellOff, Droplets, Grid3X3, Trophy, User, Volume2, VolumeX } from 'lucide-react';
import { playButtonTap } from '../utils/sound';
import { isSfxMuted, setSfxMuted } from '../utils/sfx';

interface GameHeaderProps {
  title: string;
  hint: string;
  statLabel: string;
  statValue: string | number;
  secondaryLabel?: string;
  secondaryValue?: string | number;
  makhanDrops?: number;
  playerName?: string;
  muted: boolean;
  onToggleMute: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  onBack: () => void;
  onOpenLevels?: () => void;
  onOpenLeaderboard?: () => void;
  onSwitchPlayer?: () => void;
  compact?: boolean;
  progress?: number; // optional 0..1 slim progress bar inside the top bar
}

export function GameHeader({
  title,
  hint,
  statLabel,
  statValue,
  secondaryLabel,
  secondaryValue,
  makhanDrops,
  playerName,
  muted,
  onToggleMute,
  sfxMuted,
  onToggleSfx,
  onBack,
  onOpenLevels,
  onOpenLeaderboard,
  onSwitchPlayer,
  compact = true,
  progress,
}: GameHeaderProps) {
  const [localSfxMuted, setLocalSfxMuted] = React.useState(() => isSfxMuted());
  const effectiveSfxMuted = sfxMuted !== undefined ? sfxMuted : localSfxMuted;
  const handleToggleSfx = () => {
    if (onToggleSfx) {
      onToggleSfx();
      return;
    }
    const next = !effectiveSfxMuted;
    setSfxMuted(next);
    setLocalSfxMuted(next);
    if (!next) playButtonTap();
  };
  if (compact) {
    return (
      <header className="safe-top-header safe-x relative z-20 w-full bg-[#0d0722]/96 border-b border-amber-300/22 px-3 sm:px-5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.48)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onBack();
              }}
              className="arcade-btn arcade-btn-ghost gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 min-h-[34px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span className="hidden md:inline">Hub</span>
            </button>

            <div className="min-w-0 leading-tight">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-wider text-amber-100 truncate">
                {title}
              </h1>
              <p className="hidden lg:block text-[11px] text-cream-muted/80 truncate max-w-[360px]">
                {hint}
              </p>
            </div>
          </div>

          {/* Right: Level/Stat + Username + Levels + Leaderboard + Mute */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 rounded-lg border border-amber-300/25 bg-[#19103a]/95 px-2.5 py-1.5 text-[11px] sm:text-xs tabular-nums text-cream-muted whitespace-nowrap min-h-[34px]">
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

            {typeof makhanDrops === 'number' && (
              <div
                aria-label={`${makhanDrops.toLocaleString()} Golden Makhan Drops`}
                title="Golden Makhan Drops"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/65 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-amber-200 tabular-nums whitespace-nowrap min-h-[34px] shadow-[0_0_12px_rgba(251,191,36,0.28)]"
              >
                <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80 drop-shadow-[0_0_5px_rgba(251,191,36,0.85)] shrink-0" aria-hidden="true" />
                <span>{makhanDrops.toLocaleString()}</span>
              </div>
            )}

            {playerName && (
              <button
                type="button"
                onClick={() => {
                  if (onSwitchPlayer) {
                    playButtonTap();
                    onSwitchPlayer();
                  }
                }}
                disabled={!onSwitchPlayer}
                title={onSwitchPlayer ? `Playing as ${playerName} — click to switch` : playerName}
                className={`hidden md:inline-flex items-center gap-1.5 rounded-lg border border-teal-300/25 bg-[#122038]/90 px-2.5 py-1.5 text-xs font-medium text-teal-100 whitespace-nowrap min-h-[34px] max-w-[140px] ${
                  onSwitchPlayer ? 'arcade-btn hover:border-teal-300/60' : 'cursor-default'
                }`}
              >
                <User className="h-3.5 w-3.5 text-teal-300 shrink-0" aria-hidden="true" />
                <span className="truncate">{playerName}</span>
              </button>
            )}

            {onOpenLevels && (
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLevels();
                }}
                aria-label="Select level"
                title="Select level"
                className="arcade-btn arcade-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 whitespace-nowrap shrink-0 min-h-[34px]"
              >
                <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Levels</span>
              </button>
            )}

            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLeaderboard();
                }}
                aria-label="Open leaderboard"
                title="Leaderboard"
                className="arcade-btn arcade-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 whitespace-nowrap shrink-0 min-h-[34px]"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline">Ranks</span>
              </button>
            )}

            <button
              type="button"
              data-mute-toggle
              onClick={onToggleMute}
              aria-label={muted ? 'Play flute music' : 'Mute flute music'}
              title={muted ? 'Play flute music' : 'Mute flute music'}
              className={`arcade-btn arcade-btn-ghost inline-flex h-[34px] items-center justify-center gap-1.5 rounded-lg shrink-0 whitespace-nowrap ${
                muted ? 'w-[34px] text-amber-200/75' : 'px-2.5 text-amber-200 border-amber-300/45'
              }`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-amber-200">♪ Flute</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleSfx}
              aria-label={effectiveSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={effectiveSfxMuted ? 'SFX Off — click to enable' : 'SFX On — click to mute'}
              className={`arcade-btn arcade-btn-ghost inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg shrink-0 ${
                effectiveSfxMuted
                  ? 'text-cream-muted/55 border-white/12'
                  : 'text-teal-200 border-teal-300/40'
              }`}
            >
              {effectiveSfxMuted ? (
                <BellOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bell className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        {typeof progress === 'number' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/10 overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-teal-300 via-amber-300 to-orange-400 transition-all duration-100"
              style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
            />
          </div>
        )}
      </header>
    );
  }

  return null;
}
