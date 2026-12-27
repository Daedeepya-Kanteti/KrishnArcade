import React, { useEffect, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { copyScoreCard, type ShareScorePayload } from '../utils/share';
import { sfxButtonTap } from '../utils/sfx';

interface StarRatingProps {
  stars: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'text-[10px] gap-0.5 leading-none',
  sm: 'text-xs gap-0.5 leading-none',
  md: 'text-lg gap-1 leading-none',
  lg: 'text-2xl gap-1.5 leading-none',
};

export const StarRating: React.FC<StarRatingProps> = ({
  stars,
  size = 'sm',
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(3, Math.floor(stars)));
  return (
    <div
      className={`inline-flex items-center justify-center ${SIZE_MAP[size]} ${className}`}
      aria-label={`${clamped} out of 3 stars`}
    >
      {[1, 2, 3].map((idx) => (
        <span
          key={idx}
          className={
            idx <= clamped
              ? 'text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]'
              : 'text-white/20'
          }
        >
          ★
        </span>
      ))}
    </div>
  );
};

interface ShareScoreButtonProps {
  payload: ShareScorePayload;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const ShareScoreButton: React.FC<ShareScoreButtonProps> = ({
  payload,
  label = 'Share Score',
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const handleCopy = async () => {
    sfxButtonTap();
    const ok = await copyScoreCard(payload);
    if (ok) {
      setCopied(true);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition cursor-pointer ${
        copied
          ? 'border-emerald-300/60 bg-emerald-500/20 text-emerald-100'
          : 'border-amber-200/35 bg-white/10 hover:bg-white/18 text-amber-100'
      } ${
        compact ? 'px-3 py-1.5 text-[11px] font-semibold' : 'px-4 py-2 text-xs font-semibold'
      } ${className}`}
      title="Copy score card to clipboard"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-300" />
          <span>Copied!</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-amber-300" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
