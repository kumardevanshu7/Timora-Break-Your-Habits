import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import type { Habit } from '../types';
import { hapticTap } from '../utils/haptics';
import {
  computeFallXpPenalty,
  formatShortDuration,
  getCompletedDaysFromElapsed,
  getHabitElapsedMs,
} from '../utils/timer';
import { CloudBallMascot } from './CloudBallMascot';

interface FallModalProps {
  habit: Habit | null;
  nowMs: number;
  onCancel: () => void;
  onSubmitFall: (habit: Habit, reason: string, xpPenalty: number, elapsedMs: number) => void;
}

const QUICK_REASONS = [
  'Cravings',
  'Stress',
  'Boredom',
  'Late night',
  'Social pressure',
  'Skipped sleep',
];

/**
 * Clean, honest relapse/fall logger:
 * - Shows exact clean duration lost & transparent XP penalty
 * - Requires a brief reason so users spot triggers inside the habit's Fall Log
 * - Quick chips safely append instead of overwriting user-typed notes
 * - Guarded against rapid double-taps (`submittedRef`)
 */
export const FallModal: React.FC<FallModalProps> = ({
  habit,
  nowMs,
  onCancel,
  onSubmitFall,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    submittedRef.current = false;
    if (habit) {
      setReason('');
      setError(null);
    }
  }, [habit?.id]);

  useModalEffects(Boolean(habit), onCancel);

  if (!habit) return null;

  const elapsedMs = getHabitElapsedMs(habit, nowMs);
  const completedDays = getCompletedDaysFromElapsed(elapsedMs);
  const xpPenalty = computeFallXpPenalty(completedDays);

  const handleChipClick = (chip: string) => {
    hapticTap();
    setError(null);
    setReason((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}, ${chip}`;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittedRef.current) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Write a quick reason so you remember this trigger next time.');
      return;
    }
    submittedRef.current = true;
    hapticTap();
    onSubmitFall(habit, trimmed, xpPenalty, elapsedMs);
    setReason('');
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-neutral-950/50 backdrop-blur-sm flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fall-modal-title"
      onClick={onCancel}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[360px] rounded-[32px] bg-[#FAF9F6] border border-rose-200/80 p-6 shadow-2xl animate-fade-pop max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close fall dialog"
          className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
            <X className="w-4 h-4 text-neutral-600" />
          </span>
        </button>

        <div className="flex justify-center">
          <CloudBallMascot variant="comfort" size={92} />
        </div>

        <h3
          id="fall-modal-title"
          className="font-serif text-[25px] leading-tight text-[#171717] text-center mt-1"
        >
          Log a Fall?
        </h3>
        <p className="text-[12.5px] text-neutral-600 text-center mt-1 leading-snug">
          <span className="font-bold text-[#171717]">{habit.title}</span> — being honest builds real discipline. Your timer restarts fresh right now.
        </p>

        {/* Summary pill: clean streak lost & XP penalty */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white border border-neutral-200/80 px-3 py-2.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              Clean Run
            </p>
            <p className="text-[15px] font-extrabold text-[#171717] tabular-nums mt-0.5">
              {formatShortDuration(elapsedMs)}
            </p>
          </div>
          <div className="rounded-2xl bg-rose-50 border border-rose-200/80 px-3 py-2.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 inline-flex items-center gap-1 justify-center">
              <AlertTriangle className="w-3 h-3" />
              XP Penalty
            </p>
            <p className="text-[15px] font-extrabold text-rose-700 tabular-nums mt-0.5">
              −{xpPenalty} XP
            </p>
          </div>
        </div>

        {/* Reason quick chips */}
        <div className="mt-4">
          <label
            htmlFor="fall-reason-textarea"
            className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1.5 block"
          >
            What triggered it?
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {QUICK_REASONS.map((chip) => {
              const selected = reason.toLowerCase().includes(chip.toLowerCase());
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition active:scale-95 ${
                    selected
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white text-neutral-700 border-neutral-200'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          <textarea
            id="fall-reason-textarea"
            aria-label="Reason for fall"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            rows={3}
            maxLength={240}
            placeholder="Write what happened & what you'll do differently next time..."
            className="w-full rounded-2xl bg-white border border-neutral-200 px-3.5 py-2.5 text-[13.5px] font-medium text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none"
          />
          {error && (
            <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
              {error}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 h-11 rounded-full bg-white border border-neutral-200 text-[13.5px] font-bold text-neutral-700 active:scale-95 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-[1.35] h-11 rounded-full bg-rose-600 text-white text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Fall &amp; Restart
          </button>
        </div>
      </form>
    </div>
  );
};
