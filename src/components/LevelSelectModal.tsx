// Shared 10-level selection grid modal used across all KrishnArcade 3D mini-games.

import React, { useEffect } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { playButtonTap } from '../utils/sound';
import { StarRating } from './StarRating';

export interface LevelGridEntry {
  level: number;
  title: string;
  meta: string;
}

interface LevelSelectModalProps {
  gameTitle: string;
  entries: LevelGridEntry[];
  currentLevelIdx: number;
  levelsCleared: number;
  levelStars?: Record<number, number>;
  onSelect: (idx: number) => void;
  onClose: () => void;
}

export function LevelSelectModal({
  gameTitle,
  entries,
  currentLevelIdx,
  levelsCleared,
  levelStars,
  onSelect,
  onClose,
}: LevelSelectModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const maxUnlocked = Math.min(entries.length, levelsCleared + 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${gameTitle} level select`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="safe-modal fixed inset-0 z-40 flex items-center justify-center bg-[#0b061c]/82"
    >
      <div className="safe-modal-panel animate-pop-in w-full max-w-[660px] rounded-2xl border border-amber-300/35 bg-[#1a103b] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-cream">
              {gameTitle} · Levels
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-cream-muted tabular-nums">
              Cleared <strong className="text-amber-300">{levelsCleared}</strong>/{entries.length} · Beat each stage to unlock the next
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onClose();
            }}
            aria-label="Close level select"
            className="arcade-btn arcade-btn-ghost flex h-9 w-9 items-center justify-center rounded-lg text-cream-muted hover:text-cream shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {entries.map((entry, idx) => {
            const isUnlocked = entry.level <= maxUnlocked;
            const isCleared = entry.level <= levelsCleared;
            const isCurrent = idx === currentLevelIdx;

            return (
              <button
                key={entry.level}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  playButtonTap();
                  onSelect(idx);
                }}
                className={`arcade-btn relative flex flex-col items-center justify-center rounded-xl border px-2 py-3 text-center min-h-[98px] transition-all ${
                  !isUnlocked
                    ? 'border-white/10 bg-[#120b28]/70 text-cream-muted/45 cursor-not-allowed'
                    : isCurrent
                    ? 'border-amber-300 bg-gradient-to-b from-amber-500/30 to-amber-700/25 text-cream shadow-[0_0_18px_rgba(245,158,11,0.28)]'
                    : isCleared
                    ? 'border-teal-300/45 bg-[#16273c]/90 text-cream hover:border-teal-300/80'
                    : 'border-amber-300/28 bg-[#221549]/90 text-cream hover:border-amber-300/65'
                }`}
              >
                <div className="flex items-center justify-center gap-1">
                  <span className="font-display text-lg font-bold tabular-nums leading-none">
                    {entry.level}
                  </span>
                  {isCleared && (
                    <Check
                      className="h-3.5 w-3.5 text-teal-300 shrink-0"
                      aria-label="Cleared"
                    />
                  )}
                  {!isUnlocked && (
                    <Lock
                      className="h-3.5 w-3.5 text-cream-muted/50 shrink-0"
                      aria-label="Locked"
                    />
                  )}
                </div>
                <span className="mt-1.5 text-[11px] font-medium leading-snug text-balance break-words w-full">
                  {isUnlocked ? entry.title : 'Locked'}
                </span>
                {isUnlocked && (
                  <div className="mt-1">
                    <StarRating stars={levelStars?.[entry.level] ?? (isCleared ? 1 : 0)} size="xs" />
                  </div>
                )}
                <span className="mt-0.5 text-[10px] text-cream-muted tabular-nums leading-none">
                  {entry.meta}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
