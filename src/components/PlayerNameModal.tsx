// Festive frosted-glass Sign In / Switch Player modal shown on first load
// and whenever a player clicks "Sign In", "Switch Player", or "Sign Out".

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, Sparkles, Trash2, UserCheck, UserRound, X } from 'lucide-react';
import { PeacockFeatherIcon } from './FestiveArtwork';
import { sanitizeUsername } from '../utils/leaderboard';
import { listSavedPlayers } from '../utils/storage';
import { playButtonTap } from '../utils/sound';

interface PlayerNameModalProps {
  initialName?: string;
  isGuest?: boolean;
  canCancel?: boolean;
  onConfirm: (username: string) => void;
  onPlayAsGuest: () => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => void;
  onCancel?: () => void;
}

export function PlayerNameModal({
  initialName = '',
  isGuest = false,
  canCancel = false,
  onConfirm,
  onPlayAsGuest,
  onSignOut,
  onDeleteAccount,
  onCancel,
}: PlayerNameModalProps) {
  const [name, setName] = useState(isGuest ? '' : initialName);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const accountDisplayName = isGuest ? 'Guest' : initialName || 'Guest';

  const savedPlayers = useMemo(() => listSavedPlayers(), []);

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
    if (cleaned.toLowerCase() === 'guest') {
      playButtonTap();
      onPlayAsGuest();
      return;
    }
    playButtonTap();
    onConfirm(cleaned);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign In or Switch Player"
      className="safe-modal fixed inset-0 z-50 flex items-center justify-center bg-[#060718]/72"
    >
      <div className="safe-modal-panel animate-pop-in relative w-full max-w-[440px] rounded-2xl border border-amber-300/40 bg-[linear-gradient(165deg,rgba(32,20,70,0.88)_0%,rgba(14,10,36,0.94)_100%)] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,248,231,0.22)]">
        {canCancel && onCancel && (
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onCancel();
            }}
            aria-label="Close sign in dialog"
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
            {canCancel ? 'Sign In / Switch Player' : 'Welcome to KrishnArcade'}
          </h2>
          <p className="mt-1.5 text-sm text-cream-muted">
            Username only — no password needed. Your unlocked levels &amp; scores load automatically.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
          <div>
            <label htmlFor="krishnarcade-player-name" className="block text-xs font-medium text-amber-200/85 mb-1.5">
              Username
            </label>
            <input
              ref={inputRef}
              id="krishnarcade-player-name"
              type="text"
              maxLength={20}
              autoComplete="username"
              placeholder="e.g. VrindavanPlayer, LotusRunner..."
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
            className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm sm:text-base font-semibold min-h-[46px]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{canCancel && !isGuest ? 'Switch Player' : 'Sign In & Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onPlayAsGuest();
            }}
            className="arcade-btn arcade-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-cream-muted hover:text-cream min-h-[42px]"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            <span>Play as Guest / Signed Out</span>
          </button>
        </form>

        {savedPlayers.length > 0 && (
          <div className="mt-5 pt-4 border-t border-amber-300/15">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-cream-muted/85">
                Saved Players on This Device
              </span>
              <span className="text-[11px] text-amber-200/75 tabular-nums">
                {savedPlayers.length} saved
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-0.5">
              {savedPlayers.map((p) => {
                const active = !isGuest && (initialName || '').trim().toLowerCase() === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      onConfirm(p.name);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-teal-300/70 bg-teal-500/22 text-teal-100'
                        : 'border-amber-300/25 bg-[#120c2c]/85 text-cream hover:border-amber-300/60 hover:bg-[#1f1548]'
                    }`}
                  >
                    <UserCheck className="h-3 w-3 text-teal-300 shrink-0" aria-hidden="true" />
                    <span className="max-w-[100px] truncate">{p.name}</span>
                    <span className="text-[10px] text-amber-200/80 tabular-nums">
                      {p.totalLevels}L · {p.festivalScore.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {canCancel && (onSignOut || onDeleteAccount) && (
          <div className="mt-4 pt-3 border-t border-white/10">
            {!confirmDelete ? (
              <div className="flex flex-wrap items-center justify-center gap-4">
                {!isGuest && onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      onSignOut();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200/85 hover:text-amber-100 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out to Guest</span>
                  </button>
                )}
                {onDeleteAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      setConfirmDelete(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 text-xs font-medium text-red-300 hover:text-red-200 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Account</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-red-400/45 bg-red-950/55 p-3 text-center">
                <p className="text-xs text-red-100 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <strong className="text-white">{accountDisplayName}&apos;s</strong> progress,
                  drops, stars, and Wardrobe unlocks?
                </p>
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      setConfirmDelete(false);
                    }}
                    className="arcade-btn rounded-lg border border-white/15 bg-white/8 hover:bg-white/15 px-3 py-1.5 text-xs font-medium text-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      setConfirmDelete(false);
                      onDeleteAccount?.();
                    }}
                    className="arcade-btn rounded-lg border border-red-400/60 bg-red-600/85 hover:bg-red-500 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Delete Permanently
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <p className="mt-3.5 text-center text-[11px] text-cream-muted/70">
          Progress stays saved locally per username — sign back in anytime to continue.
        </p>
      </div>
    </div>
  );
}
