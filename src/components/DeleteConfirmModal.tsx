import React, { useEffect, useRef } from 'react';
import { Archive, Trash2, X } from 'lucide-react';
import { CloudBallMascot } from './CloudBallMascot';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticTap } from '../utils/haptics';

interface DeleteConfirmModalProps {
  habitTitle: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  /** Optional real Archive action matching the helper copy */
  onArchiveInstead?: () => void;
}

/**
 * Dedicated delete confirmation popup featuring `flame-delete.png`
 * nervously peeking into its coral mini trash bin, guarded against double-taps.
 */
export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  habitTitle,
  onCancel,
  onConfirm,
  onArchiveInstead,
}) => {
  const submittedRef = useRef(false);

  useEffect(() => {
    submittedRef.current = false;
  }, [habitTitle]);

  useModalEffects(Boolean(habitTitle), onCancel);
  if (!habitTitle) return null;

  return (
    <div
      className="fixed inset-0 z-[75] bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Delete habit confirmation"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-[320px] rounded-[30px] bg-[#FAF9F6] border border-neutral-200/80 p-6 text-center shadow-2xl animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel delete"
          className="absolute top-2 right-2 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
            <X className="w-4 h-4 text-neutral-600" />
          </span>
        </button>

        <div className="flex justify-center mt-1">
          <CloudBallMascot variant="delete" size={132} />
        </div>

        <h3 className="font-serif text-[25px] leading-tight text-[#171717] mt-2">
          Delete this habit?
        </h3>
        <p className="text-[13px] text-neutral-500 mt-1.5 leading-relaxed">
          “<span className="font-semibold text-neutral-700">{habitTitle}</span>” will be permanently removed.
          {onArchiveInstead ? ' You can also archive it instead.' : ''}
        </p>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onCancel();
            }}
            className="flex-1 h-12 rounded-full bg-white border border-neutral-200 text-[14px] font-bold text-neutral-700 active:scale-95 transition"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={() => {
              if (submittedRef.current) return;
              submittedRef.current = true;
              hapticTap();
              onConfirm();
            }}
            className="flex-1 h-12 rounded-full bg-rose-500 text-white text-[14px] font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>

        {onArchiveInstead && (
          <button
            type="button"
            onClick={() => {
              if (submittedRef.current) return;
              submittedRef.current = true;
              hapticTap();
              onArchiveInstead();
            }}
            className="mt-2.5 w-full h-11 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Archive className="w-4 h-4" />
            Archive instead
          </button>
        )}
      </div>
    </div>
  );
};
