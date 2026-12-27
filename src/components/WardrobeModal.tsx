import React from 'react';
import { Check, Droplets, Lock, Sparkles, X } from 'lucide-react';
import { COSMETICS, type CosmeticId } from '../utils/cosmetics';
import { sfxButtonTap, sfxWardrobeEquip } from '../utils/sfx';

interface WardrobeModalProps {
  open: boolean;
  drops: number;
  unlocked: CosmeticId[];
  equipped: CosmeticId;
  onUnlock: (id: CosmeticId, cost: number) => void;
  onEquip: (id: CosmeticId) => void;
  onClose: () => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  open,
  drops,
  unlocked,
  equipped,
  onUnlock,
  onEquip,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="safe-modal fixed inset-0 z-50 flex items-center justify-center bg-[#070515]/80"
      onClick={() => {
        sfxButtonTap();
        onClose();
      }}
    >
      <div
        className="safe-modal-panel relative w-full max-w-lg rounded-3xl border border-amber-200/35 bg-[#150f30] shadow-[0_24px_70px_rgba(0,0,0,0.65)] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            sfxButtonTap();
            onClose();
          }}
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-amber-100 flex items-center justify-center transition cursor-pointer"
          aria-label="Close wardrobe"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pr-10 mb-1">
          <div className="w-9 h-9 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center">
            <Sparkles className="w-4.5 h-4.5 text-amber-300" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-100 leading-tight">
              Bal Krishna Wardrobe
            </h2>
            <p className="text-xs text-indigo-200/80">
              Earn Golden Makhan Drops by clearing levels &amp; earning stars.
            </p>
          </div>
        </div>

        <div className="mt-4 mb-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-400/70 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 text-amber-100 text-xs font-bold shadow-[0_0_14px_rgba(251,191,36,0.35)] tabular-nums">
          <Droplets className="w-4 h-4 text-amber-300 fill-amber-400/80 shrink-0" aria-hidden="true" />
          <span>{drops.toLocaleString()} Golden Makhan Drops</span>
        </div>

        <div className="space-y-2.5">
          {COSMETICS.map((item) => {
            const isUnlocked = item.cost === 0 || unlocked.includes(item.id);
            const isEquipped = equipped === item.id;
            const canAfford = drops >= item.cost;

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                  isEquipped
                    ? 'border-amber-300/70 bg-amber-400/12'
                    : 'border-white/12 bg-white/5 hover:bg-white/8'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-2xl border border-white/25 shrink-0 shadow-inner relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${item.swatchPrimary} 0%, ${item.swatchAccent} 100%)`,
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/15 via-transparent to-white/35" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-amber-50 truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/10 text-amber-200 border border-white/10">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-200/80 leading-snug mt-0.5">
                      {item.tagline}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isEquipped ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-300/50 text-emerald-100 text-[11px] font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      Equipped
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        sfxWardrobeEquip();
                        onEquip(item.id);
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-amber-400/90 hover:bg-amber-300 text-[#1b102f] text-[11px] font-bold transition cursor-pointer"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        if (!canAfford) return;
                        sfxWardrobeEquip();
                        onUnlock(item.id, item.cost);
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-[#1b102f] cursor-pointer'
                          : 'bg-white/8 border border-white/12 text-white/40 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>{item.cost}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
