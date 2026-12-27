// Festive frosted-glass Player Name modal shown on first load (over 3D night sky)
// and whenever a player clicks "Switch Player".

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { PeacockFeatherIcon } from './FestiveArtwork';
import { sanitizeUsername } from '../utils/leaderboard';
import { playButtonTap } from '../utils/sound';

interface PlayerNameModalProps {
  initialName?: string;
  canCancel?: boolean;
  onConfirm: (username: string) => void;
  onCancel?: () => void;
}

export function PlayerNameModal({
  initialName = '',
  canCancel = false,
  onConfirm,
  onCancel,
}: PlayerNameModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    if (!canCancel || !onCancel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canCancel, onCancel]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeUsername(name);
    if (cleaned.length < 2) {
      setError('Please enter at least 2 characters.');
      return;
    }
    playButtonTap();
    onConfirm(cleaned);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enter Your Player Name"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060718]/58"
    >
      <div className="animate-pop-in relative w-full max-w-[420px] rounded-2xl border border-amber-300/40 bg-[linear-gradient(165deg,rgba(32,20,70,0.86)_0%,rgba(14,10,36,0.92)_100%)] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,248,231,0.2)]">
        {canCancel && onCancel && (
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onCancel();
            }}
            aria-label="Cancel switching player"
            className="arcade-btn arcade-btn-ghost absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-cream-muted hover:text-cream"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-teal-300/35 bg-teal-500/12">
            <PeacockFeatherIcon className="h-9 w-9 drop-shadow-[0_0_14px_rgba(45,212,191,0.6)]" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-200 to-amber-400">
            {canCancel ? 'Switch Player' : 'Enter Your Player Name'}
          </h2>
          <p className="mt-1.5 text-sm text-cream-muted">
            {canCancel
              ? 'Save scores under a different name on this device.'
              : 'Welcome to KrishnArcade! Log your scores and climb the festival leaderboard.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3.5">
          <div>
            <label htmlFor="krishnarcade-player-name" className="sr-only">
              Player Name
            </label>
            <input
              ref={inputRef}
              id="krishnarcade-player-name"
              type="text"
              maxLength={20}
              autoComplete="nickname"
              placeholder="e.g. Kanha, Radha, Arjun..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              className="w-full rounded-xl border border-amber-300/35 bg-[#0c0820]/85 px-4 py-3 text-base font-medium text-cream placeholder:text-cream-muted/45 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/30"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-orange-300">{error}</p>
            )}
          </div>

          <button
            type="submit"
            className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm sm:text-base font-semibold min-h-[48px]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{canCancel ? 'Play as This Player' : 'Enter the Courtyard'}</span>
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-cream-muted/75">
          Each player tracks their own Festival Score, unlocks &amp; high scores locally.
        </p>
      </div>
    </div>
  );
}
