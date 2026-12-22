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
      style={{ top: 'calc(max(var(--sat), 12px) + 10px)' }}
    >
      <div className="w-full max-w-[420px] rounded-[24px] bg-white border border-emerald-200 shadow-[0_18px_42px_rgba(17,24,39,0.18),0_4px_14px_rgba(16,185,129,0.16)] p-3 pl-2.5 flex items-center gap-2.5 pointer-events-auto">
        <div className="shrink-0">
          <CloudBallMascot variant="reminder" size={44} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <p className="text-[13px] font-extrabold text-[#171717] leading-tight whitespace-nowrap truncate">
              Update v{versionName}
            </p>
          </div>
          <p className="text-[11px] font-medium text-neutral-500 leading-snug mt-0.5 truncate">
            New fixes & improvements ready
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onGoToUpdate();
          }}
          className="shrink-0 h-9 px-3 rounded-full bg-[#171717] text-white text-[11.5px] font-bold flex items-center gap-1 active:scale-95 transition whitespace-nowrap"
        >
          Update
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Dismiss update popup"
          onClick={() => {
            hapticTap();
            onDismiss();
          }}
          className="-mr-1 w-9 h-9 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0 active:scale-90 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
