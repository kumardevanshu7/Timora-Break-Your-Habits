import React from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface OtaFloatingPopupProps {
  visible: boolean;
  versionName: string;
  onGoToUpdate: () => void;
  onDismiss: () => void;
}

/**
 * Non-blocking top floating popup displayed when a silent check finds an update
 * (and user isn't currently on the Settings tab).
 */
export const OtaFloatingPopup: React.FC<OtaFloatingPopupProps> = ({
  visible,
  versionName,
  onGoToUpdate,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-3 z-[55] flex justify-center pointer-events-none animate-fade-pop"
      style={{ top: 'calc(var(--sat) + 10px)' }}
    >
      <div className="w-full max-w-[420px] rounded-[24px] bg-white/96 backdrop-blur-xl border border-emerald-200/90 shadow-[0_14px_34px_rgba(16,185,129,0.22),0_2px_10px_rgba(17,24,39,0.08)] p-2.5 pl-2 flex items-center gap-2.5 pointer-events-auto">
        <div className="shrink-0">
          <CloudBallMascot variant="reminder" size={46} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <p className="text-[12.5px] font-extrabold text-[#171717] truncate">
              New Update • v{versionName}
            </p>
          </div>
          <p className="text-[11px] font-medium text-neutral-500 truncate mt-0.5">
            Fresh features & smoother animations ready!
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onGoToUpdate();
          }}
          className="shrink-0 h-9 px-3 rounded-full bg-[#171717] text-white text-[11.5px] font-bold flex items-center gap-1 active:scale-95 transition"
        >
          Go to Update
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Dismiss update popup"
          onClick={() => {
            hapticTap();
            onDismiss();
          }}
          className="-mr-1 w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition"
        >
          <span className="w-7 h-7 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center">
            <X className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
};
