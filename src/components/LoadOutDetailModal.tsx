import React, { useEffect, useState } from 'react';
import {
  Droplets,
  FastForward,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { CharacterGender } from '../config/evolution';
import {
  computeLoadOutPhase,
  getLoadOutPreset,
  type LoadOutHabit,
} from '../config/loadOut';
import type { LoadOutBodyTemplateId } from '../config/loadOutBodyTemplates';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import { formatShortDuration, getRemainingToNextDayMs } from '../utils/timer';
import { LoadOutBodyFigure } from './LoadOutBodyFigure';

interface LoadOutDetailModalProps {
  item: LoadOutHabit | null;
  gender: CharacterGender;
  bodyTemplate: LoadOutBodyTemplateId;
  isSandboxOnly: boolean;
  isBeta?: boolean;
  nowMs?: number;
  onClose: () => void;
  onAdvanceDays: (id: string, delta: number) => void;
  onSetDays: (id: string, days: number) => void;
  onReplayDrop: (id: string) => void;
  onFallReset: (id: string) => void;
  onRemove: (id: string) => void;
}

const STEPS = [
  { key: 'drain', label: '0–20d Drain', min: 0 },
  { key: 'cleared', label: '21d Empty', min: 21 },
  { key: 'water', label: '22–41d Water', min: 22 },
  { key: 'pure', label: '42d+ Pure', min: 42 },
] as const;

export const LoadOutDetailModal: React.FC<LoadOutDetailModalProps> = ({
  item,
  gender,
  bodyTemplate,
  isSandboxOnly,
  isBeta = false,
  nowMs = Date.now(),
  onClose,
  onAdvanceDays,
  onSetDays,
  onReplayDrop,
  onFallReset,
  onRemove,
}) => {
  const [confirmAction, setConfirmAction] = useState<null | 'reset' | 'remove'>(null);
  const open = Boolean(item);
  useModalEffects(open, onClose);
  const { sheetStyle, backdropStyle, onSheetTransitionEnd, handleTouchProps, bodyScrollTouchHandlers } =
    useSheetDragClose({ onClose });

  useEffect(() => {
    setConfirmAction(null);
  }, [item?.id, open]);

  if (!item) return null;

  const preset = getLoadOutPreset(item.presetId);
  const info = computeLoadOutPhase(item.days);
  const hasLiveTimer =
    !isSandboxOnly &&
    typeof item.startedAtMs === 'number' &&
    Number.isFinite(item.startedAtMs) &&
    item.startedAtMs > 0;
  const remainingMs = hasLiveTimer
    ? getRemainingToNextDayMs(Math.max(0, nowMs - item.startedAtMs!))
    : 0;

  const stageIdx =
    info.phase === 'drain'
      ? 0
      : info.phase === 'cleared'
        ? 1
        : info.phase === 'water'
          ? 2
          : 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      style={backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} Load Out details`}
    >
      <div
        className="w-full max-w-[460px] max-h-[92vh] bg-white rounded-t-[30px] shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        style={{
          ...sheetStyle,
          paddingBottom: 'calc(var(--sab) + 18px)',
        }}
        onTransitionEnd={onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center touch-none" {...handleTouchProps}>
          <span className="w-10 h-1.5 rounded-full bg-neutral-200" />
        </div>

        {/* Header */}
        <div className="px-5 pb-1.5 flex items-start justify-between gap-2 touch-none" {...handleTouchProps}>
          <div className="min-w-0">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold"
              style={{ backgroundColor: preset.pillBg, color: preset.pillText }}
            >
              Day {info.safeDays} • {info.pillLabel}
            </span>
            <h2 className="font-serif text-[23px] text-[#171717] leading-tight mt-0.5">
              {item.title} Load Out
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700 active:scale-95 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 space-y-2.5" {...bodyScrollTouchHandlers}>
          {/* Hero silhouette stage */}
          <div
            className={`rounded-[24px] border border-slate-200/80 py-2.5 px-4 flex flex-col items-center ${
              info.phase === 'pure'
                ? 'bg-gradient-to-b from-[#E7F5FF] to-[#D7ECFF]'
                : info.phase === 'cleared'
                  ? 'bg-gradient-to-b from-[#F1FBF6] to-[#E6F6EE]'
                  : 'bg-[#EEF3F8]'
            }`}
          >
            <LoadOutBodyFigure
              presetId={item.presetId}
              gender={gender}
              templateId={bodyTemplate}
              days={item.days}
              dropAnimNonce={item.dropAnimNonce}
              size="md"
            />
            <p className="mt-1.5 text-[13.5px] font-extrabold text-slate-900 text-center">
              {info.statusTitle}
            </p>
            <p className="text-[11.5px] text-slate-600 text-center max-w-[290px] mt-0.5 leading-snug">
              {info.statusSub}
            </p>
            {hasLiveTimer && (
              <span className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/80 text-[10.5px] font-bold text-slate-700 tabular-nums">
                Live 24h • Day {info.safeDays + 1} in {formatShortDuration(remainingMs)}
              </span>
            )}
            {!isSandboxOnly && isBeta && (
              <p className="mt-1.5 text-[10px] font-semibold text-slate-500">
                Beta • Saved on this device
              </p>
            )}
          </div>

          {/* 4-Step 21+21d Timeline */}
          <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-neutral-600">
              <span>42-Day Transformation</span>
              <span>{info.journeyPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-neutral-200 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${info.journeyPct}%`,
                  background:
                    info.safeDays >= 22
                      ? 'linear-gradient(90deg, #60B7FF 0%, #2563EB 100%)'
                      : `linear-gradient(90deg, ${preset.fillTop} 0%, ${preset.fillBottom} 100%)`,
                }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {STEPS.map((st, idx) => {
                const reached = stageIdx >= idx;
                const current = stageIdx === idx;
                return (
                  <div
                    key={st.key}
                    className={`rounded-xl px-1.5 py-1.5 text-center border text-[9.5px] font-bold leading-tight ${
                      current
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : reached
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-neutral-400 border-neutral-200/80'
                    }`}
                  >
                    {st.label}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Admin Demo Sandbox Controls */}
          {isSandboxOnly && (
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200/90 p-3 space-y-2">
              <div className="flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-amber-800" />
                <p className="text-[11px] font-extrabold text-amber-950">
                  Admin Demo Controls
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onAdvanceDays(item.id, 1);
                  }}
                  className="h-9 rounded-xl bg-white border border-amber-200 text-amber-950 text-[11.5px] font-bold inline-flex items-center justify-center gap-1 active:scale-95 transition"
                >
                  <FastForward className="w-3 h-3" />
                  +1 Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onAdvanceDays(item.id, 7);
                  }}
                  className="h-9 rounded-xl bg-white border border-amber-200 text-amber-950 text-[11.5px] font-bold active:scale-95 transition"
                >
                  +7 Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticSuccess();
                    onSetDays(item.id, 21);
                  }}
                  className="h-9 rounded-xl bg-emerald-600 text-white text-[11.5px] font-bold active:scale-95 transition"
                >
                  Day 21
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onSetDays(item.id, 42);
                  }}
                  className="h-9 rounded-xl bg-sky-600 text-white text-[11.5px] font-bold active:scale-95 transition"
                >
                  Day 42
                </button>
                <button
                  type="button"
                  disabled={info.phase !== 'drain'}
                  onClick={() => {
                    hapticTap();
                    onReplayDrop(item.id);
                  }}
                  className={`h-9 rounded-xl border text-[11.5px] font-bold transition col-span-2 ${
                    info.phase === 'drain'
                      ? 'bg-white border-amber-200 text-amber-950 active:scale-95'
                      : 'bg-amber-50/50 border-amber-200/60 text-amber-900/45 cursor-not-allowed'
                  }`}
                >
                  {info.phase === 'drain' ? 'Replay Fill Drop' : 'Drop replay (Day 0–20)'}
                </button>
              </div>
            </div>
          )}

          {/* Fall Reset + Remove with safe in-app confirmation step */}
          {confirmAction ? (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2 pb-3 animate-fade-pop">
              <p className="text-[12px] font-bold text-rose-950 text-center">
                {confirmAction === 'reset'
                  ? `Reset "${item.title}" back to Day 0?`
                  : `Remove "${item.title}" from Load Out?`}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setConfirmAction(null);
                  }}
                  className="flex-1 h-10 rounded-full bg-white border border-rose-200 text-neutral-700 text-[12px] font-bold active:scale-95 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    if (confirmAction === 'reset') {
                      onFallReset(item.id);
                      setConfirmAction(null);
                    } else {
                      setConfirmAction(null);
                      onRemove(item.id);
                      onClose();
                    }
                  }}
                  className="flex-1 h-10 rounded-full bg-rose-600 text-white text-[12px] font-bold active:scale-95 transition"
                >
                  {confirmAction === 'reset' ? 'Yes, reset Day 0' : 'Yes, remove'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 pb-1">
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setConfirmAction('reset');
                }}
                className="flex-1 h-11 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Fall → Refill Day 0
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setConfirmAction('remove');
                }}
                aria-label="Remove Load Out"
                className="h-11 w-11 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center active:scale-95 transition shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
