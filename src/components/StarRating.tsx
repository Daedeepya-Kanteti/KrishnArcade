import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  buildWhatsAppShareUrl,
  copyScoreCard,
  formatScoreCard,
  type ShareScorePayload,
} from '../utils/share';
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

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m0 18.17c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.4c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c.02 4.54-3.68 8.25-8.22 8.25m4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28" />
  </svg>
);

interface ShareScoreButtonProps {
  payload: ShareScorePayload;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const ShareScoreButton: React.FC<ShareScoreButtonProps> = ({
  payload,
  label = 'Share on WhatsApp',
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const message = formatScoreCard(payload);
  const waUrl = buildWhatsAppShareUrl(message);

  const handleCopy = async () => {
    sfxButtonTap();
    const ok = await copyScoreCard(payload);
    if (ok) {
      setCopied(true);
    }
  };

  return (
    <div className={`inline-flex items-center justify-center gap-2 flex-wrap ${className}`}>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sfxButtonTap()}
        title="Share directly on WhatsApp"
        className={`arcade-btn inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-400/45 bg-[#120d2a]/90 text-emerald-200 transition-all hover:border-emerald-300/85 hover:bg-emerald-500/20 hover:text-emerald-100 hover:shadow-[0_0_16px_rgba(16,185,129,0.34)] whitespace-nowrap ${
          compact
            ? 'px-3 py-1.5 text-[11px] font-semibold min-h-[34px]'
            : 'px-4 py-2 text-xs font-semibold min-h-[38px]'
        }`}
      >
        <WhatsAppIcon className={compact ? 'w-3.5 h-3.5 text-emerald-400 shrink-0' : 'w-4 h-4 text-emerald-400 shrink-0'} />
        <span>{label}</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy score text for Discord or other apps"
        className={`arcade-btn inline-flex items-center justify-center gap-1.5 rounded-full border transition-all whitespace-nowrap cursor-pointer ${
          copied
            ? 'border-emerald-300/70 bg-emerald-500/22 text-emerald-100'
            : 'border-amber-200/25 bg-[#181136]/88 text-cream-muted hover:border-amber-300/55 hover:text-cream'
        } ${
          compact
            ? 'px-2.5 py-1.5 text-[11px] font-medium min-h-[34px]'
            : 'px-3 py-2 text-xs font-medium min-h-[38px]'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
            <span>Copied!</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-amber-300/85 shrink-0" aria-hidden="true" />
            <span>Copy Score</span>
          </>
        )}
      </button>
    </div>
  );
};
