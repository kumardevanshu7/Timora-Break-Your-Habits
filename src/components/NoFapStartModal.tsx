import React from 'react';
import { Flame, ShieldCheck, X } from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import { hapticTap } from '../utils/haptics';

interface NoFapStartModalProps {
  open: boolean;
  habitTitle: string;
  onClose: () => void;
}

/**
 * Dedicated encouraging popup shown when a user starts a NoFap / retention / porn-free habit.
 */
export const NoFapStartModal: React.FC<NoFapStartModalProps> = ({
  open,
  habitTitle,
  onClose,
}) => {
  useModalEffects(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-neutral-950/50 backdrop-blur-sm flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nofap-start-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[350px] rounded-[32px] bg-gradient-to-b from-[#FFF8F1] via-[#FFFFFF] to-[#FFF5EB] border border-orange-200/90 p-6 text-center shadow-[0_24px_60px_rgba(234,88,12,0.22)] animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close message"
          className="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-orange-200/70 flex items-center justify-center">
            <X className="w-4 h-4 text-neutral-600" />
          </span>
        </button>

        {/* Animated Flame Emblem */}
        <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 border border-orange-200/80 flex items-center justify-center relative shadow-inner">
          <div className="absolute inset-0 rounded-full bg-orange-400/20 blur-md animate-fire-glow" />
          <Flame className="w-11 h-11 text-orange-500 fill-amber-400 animate-fire-flicker relative z-10" />
        </div>

        <span className="mt-3.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-[10.5px] font-extrabold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          Iron Will Mode
        </span>

        <h3
          id="nofap-start-title"
          className="font-serif text-[23px] leading-[1.18] text-[#171717] mt-2.5"
        >
          It must be hard — now that you’ve started, don’t stop.
        </h3>

        <p className="text-[12.5px] text-neutral-600 mt-2.5 leading-relaxed">
          <span className="font-bold text-[#171717]">{habitTitle}</span> takes real strength. Stay locked in every single day — once you reach{' '}
          <span className="font-extrabold text-orange-600">Day {NOFAP_STREAK_UNLOCK_DAYS}</span>, you’ll unlock the animated{' '}
          <span className="font-bold text-[#171717]">Fire Streak</span> tab right inside your navigation!
        </p>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onClose();
          }}
          className="mt-5 w-full h-12 rounded-full bg-gradient-to-r from-[#FF7A18] via-[#FF5E2B] to-[#EA580C] text-white text-[14.5px] font-extrabold shadow-[0_12px_26px_rgba(234,88,12,0.34)] active:scale-95 transition"
        >
          I won’t stop
        </button>
      </div>
    </div>
  );
};
