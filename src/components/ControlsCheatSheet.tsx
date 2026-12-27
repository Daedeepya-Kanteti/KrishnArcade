import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { sfxButtonTap } from '../utils/sfx';

export interface ControlHint {
  keys: string;
  action: string;
}

interface ControlsCheatSheetProps {
  title: string;
  hints: ControlHint[];
  className?: string;
}

export const ControlsCheatSheet: React.FC<ControlsCheatSheetProps> = ({
  title,
  hints,
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          sfxButtonTap();
          setOpen((v) => !v);
        }}
        className="w-8 h-8 rounded-full bg-[#160f32]/85 hover:bg-[#23184c]/95 border border-amber-200/25 text-amber-100 flex items-center justify-center transition shadow-md cursor-pointer"
        title="Controls Cheat-Sheet"
        aria-label="Toggle controls cheat-sheet"
      >
        <HelpCircle className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-10 z-50 w-56 rounded-2xl border border-amber-200/30 bg-[#120c28]/95 shadow-2xl p-3 text-left pointer-events-auto"
          role="dialog"
          aria-label={`${title} controls`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-200">
              {title} Controls
            </span>
            <button
              type="button"
              onClick={() => {
                sfxButtonTap();
                setOpen(false);
              }}
              className="w-5 h-5 rounded-full hover:bg-white/10 text-amber-100/80 flex items-center justify-center cursor-pointer"
              aria-label="Close controls"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            {hints.map((h) => (
              <div
                key={`${h.keys}-${h.action}`}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-amber-200 shrink-0">
                  {h.keys}
                </span>
                <span className="text-indigo-100/90 text-right">{h.action}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
