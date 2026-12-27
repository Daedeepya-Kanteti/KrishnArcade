// Tabbed Leaderboard modal accessible from the Hub and every game's Win/Game Over screen.

import React, { useEffect, useState } from 'react';
import { Award, Crown, Medal, Trophy, X } from 'lucide-react';
import {
  formatRelativeTime,
  LeaderboardGameId,
  LeaderboardStore,
  normalizePlayerId,
} from '../utils/leaderboard';
import { playButtonTap } from '../utils/sound';
import { ShareScoreButton } from './StarRating';

interface LeaderboardModalProps {
  store: LeaderboardStore;
  currentPlayer: string;
  initialTab?: LeaderboardGameId;
  totalStars?: number;
  makhanDrops?: number;
  onClose: () => void;
}

const TABS: Array<{ id: LeaderboardGameId; label: string; shortLabel: string; levelMax: number }> = [
  { id: 'festival', label: 'All Games (Festival Score)', shortLabel: 'All Games', levelMax: 50 },
  { id: 'makhan', label: 'Makhan Chor 3D', shortLabel: 'Makhan Chor', levelMax: 10 },
  { id: 'kaliya', label: 'Kaliya Dodge 3D', shortLabel: 'Kaliya Dodge', levelMax: 10 },
  { id: 'dahi', label: 'Dahi Handi 3D', shortLabel: 'Dahi Handi', levelMax: 10 },
  { id: 'gokul', label: 'Gokul Dash 3D', shortLabel: 'Gokul Dash', levelMax: 10 },
  { id: 'matka', label: 'Matka Smash 3D', shortLabel: 'Matka Smash', levelMax: 10 },
];

export function LeaderboardModal({
  store,
  currentPlayer,
  initialTab = 'festival',
  totalStars,
  makhanDrops,
  onClose,
}: LeaderboardModalProps) {
  const [tab, setTab] = useState<LeaderboardGameId>(initialTab);
  const currentId = normalizePlayerId(currentPlayer);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeTabMeta = TABS.find((t) => t.id === tab) ?? TABS[0];
  const entries = store[tab];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KrishnArcade Leaderboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="safe-modal fixed inset-0 z-50 flex items-center justify-center bg-[#09051a]/82"
    >
      <div className="animate-pop-in w-full max-w-[660px] max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex flex-col rounded-2xl border border-amber-300/38 bg-[linear-gradient(170deg,#201447_0%,#110a28_100%)] p-4 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-300 shrink-0">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-cream leading-tight">
                Festival Leaderboard
              </h2>
              <p className="text-xs sm:text-sm text-cream-muted">
                Top players across KrishnArcade · You are{' '}
                <strong className="text-amber-300">{currentPlayer}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onClose();
            }}
            aria-label="Close leaderboard"
            className="arcade-btn arcade-btn-ghost flex h-9 w-9 items-center justify-center rounded-lg text-cream-muted hover:text-cream shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 shrink-0" role="tablist" aria-label="Leaderboard games">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playButtonTap();
                  setTab(t.id);
                }}
                className={`arcade-btn rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'border-amber-300 bg-gradient-to-b from-amber-400/30 to-amber-600/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.28)]'
                    : 'border-amber-300/20 bg-[#170f33] text-cream-muted hover:border-amber-300/50 hover:text-cream'
                }`}
              >
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Table Header */}
        <div className="mt-4 grid grid-cols-[44px_1fr_86px_74px_76px] sm:grid-cols-[48px_1fr_98px_86px_92px] items-center gap-2 px-3 pb-2 border-b border-amber-300/18 text-[11px] font-semibold uppercase tracking-wider text-cream-muted/75 shrink-0">
          <span>Rank</span>
          <span>Player</span>
          <span className="text-right">Score</span>
          <span className="text-right">Level</span>
          <span className="text-right hidden sm:block">Updated</span>
          <span className="text-right sm:hidden">When</span>
        </div>

        {/* Entries List */}
        <div className="mt-2 overflow-y-auto flex-1 pr-0.5 space-y-1.5">
          {entries.map((entry, idx) => {
            const rank = idx + 1;
            const isCurrent = entry.playerId === currentId;
            return (
              <div
                key={entry.playerId}
                className={`grid grid-cols-[44px_1fr_86px_74px_76px] sm:grid-cols-[48px_1fr_98px_86px_92px] items-center gap-2 rounded-xl border px-3 py-2.5 text-xs sm:text-sm transition-colors ${
                  isCurrent
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500/26 via-amber-400/18 to-amber-600/20 shadow-[0_0_20px_rgba(245,158,11,0.28)]'
                    : rank === 1
                    ? 'border-amber-300/32 bg-[#23174d]/85'
                    : 'border-white/8 bg-[#181036]/75'
                }`}
              >
                <div className="flex items-center gap-1 font-display font-bold tabular-nums">
                  {rank === 1 ? (
                    <Crown className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                  ) : rank === 2 ? (
                    <Medal className="h-4 w-4 text-slate-200 shrink-0" aria-hidden="true" />
                  ) : rank === 3 ? (
                    <Award className="h-4 w-4 text-orange-300 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="w-4 text-center text-cream-muted/70">{rank}</span>
                  )}
                  {rank <= 3 && (
                    <span className={rank === 1 ? 'text-amber-200' : 'text-cream-muted'}>
                      {rank}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex items-center gap-2">
                  <span
                    className={`font-semibold truncate ${
                      isCurrent ? 'text-amber-100' : 'text-cream'
                    }`}
                  >
                    {entry.username}
                  </span>
                  {isCurrent && (
                    <span className="rounded border border-amber-300/60 bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200 shrink-0">
                      You
                    </span>
                  )}
                </div>

                <div
                  className={`text-right font-semibold tabular-nums ${
                    isCurrent ? 'text-amber-200' : 'text-amber-300/95'
                  }`}
                >
                  {entry.score.toLocaleString()}
                </div>

                <div className="text-right text-cream-muted tabular-nums">
                  {entry.highestLevel}/{activeTabMeta.levelMax}
                </div>

                <div className="text-right text-[11px] text-cream-muted/80 tabular-nums whitespace-nowrap">
                  {formatRelativeTime(entry.updatedAt)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Share Footer */}
        <div className="mt-3 pt-3 border-t border-amber-300/18 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <span className="text-[11px] text-cream-muted">
            {typeof totalStars === 'number'
              ? `${totalStars}/150★${typeof makhanDrops === 'number' ? ` · 🧈 ${makhanDrops.toLocaleString()}` : ''}`
              : `Share your ${activeTabMeta.shortLabel} journey`}
          </span>
          <ShareScoreButton
            compact
            label="Share Overall Score"
            payload={{
              kind: 'overall',
              playerName: currentPlayer,
              gameTitle: 'All Games',
              festivalScore:
                store.festival.find((e) => e.playerId === currentId)?.score ??
                entries.find((e) => e.playerId === currentId)?.score ??
                0,
              totalStars: totalStars ?? 0,
              maxStars: 150,
              drops: makhanDrops ?? 0,
            }}
          />
        </div>
      </div>
    </div>
  );
}
