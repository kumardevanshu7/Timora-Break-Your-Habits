import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, RotateCcw, Trash2, Zap } from 'lucide-react';
import { getPastelColor } from '../config/colors';
import { getHabitSaiyanForm, getLevelInfo } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { Habit } from '../types';
import { isNoFapHabit, NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import { HabitIconGlyph } from './HabitIconGlyph';
import { hapticTap } from '../utils/haptics';
import {
  formatHoldDaysLabel,
  formatTotalHoursTimer,
  getCompletedDaysFromElapsed,
  getFractionalDaysFromElapsed,
  getHabitElapsedMs,
} from '../utils/timer';

interface HabitBarCardProps {
  habit: Habit;
  nowMs: number;
  index: number;
  onPressFall: (habit: Habit) => void;
  onOpenDetail: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

const EDIT_REVEAL_PX = 76;
const FALL_ACTION_PX = 68;
const DELETE_ACTION_PX = 72;
const RIGHT_REVEAL_PX = FALL_ACTION_PX + DELETE_ACTION_PX; // 140px
const HOLD_DELAY_MS = 400;

/**
 * Clean luxury pastel quit-timer bar:
 * - Right side: editorial medium-bold `HH:MM:SS` timer (e.g. `48:02:34`) with `days/target` below
 * - Swipe RIGHT -> reveals Edit (left)
 * - Swipe LEFT  -> reveals BOTH Fall + Delete (right)
 * - Press & Hold -> pops up simple `2 days+` badge!
 */
export const HabitBarCard: React.FC<HabitBarCardProps> = ({
  habit,
  nowMs,
  index,
  onPressFall,
  onOpenDetail,
  onEdit,
  onRequestDelete,
}) => {
  const color = getPastelColor(habit.colorId);

  const elapsedMs = getHabitElapsedMs(habit, nowMs);
  const liveDays = habit.archived ? habit.days : getCompletedDaysFromElapsed(elapsedMs);
  const hasRedFlame =
    liveDays >= NOFAP_STREAK_UNLOCK_DAYS && (habit.icon === 'flame' || isNoFapHabit(habit));
  const fracDays = getFractionalDaysFromElapsed(elapsedMs);
  const level = getLevelInfo(liveDays);
  const saiyanForm = getHabitSaiyanForm(liveDays);
  const formMeta = saiyanForm !== 'none' ? SAIYAN_FORM_META[saiyanForm] : null;
  const isSaiyan = level.isSuperSaiyan;

  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [holdAnchor, setHoldAnchor] = useState<{ top: number; right: number; below: boolean } | null>(null);

  const cardWrapRef = useRef<HTMLDivElement | null>(null);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const baseOffsetRef = useRef(0);
  const currentOffsetRef = useRef(0);
  const lockedDirRef = useRef<'none' | 'h' | 'v'>('none');
  const holdTimerRef = useRef<number | null>(null);
  const hidePopupTimerRef = useRef<number | null>(null);
  const didHoldTriggerRef = useRef(false);

  const rightRevealPx = habit.archived ? DELETE_ACTION_PX : RIGHT_REVEAL_PX;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearHoldTimer();
      if (hidePopupTimerRef.current !== null) {
        window.clearTimeout(hidePopupTimerRef.current);
      }
    };
  }, []);

  const triggerHoldPopup = () => {
    didHoldTriggerRef.current = true;
    hapticTap();
    const rect = cardWrapRef.current?.getBoundingClientRect();
    if (rect) {
      const showBelow = rect.top < 185;
      setHoldAnchor({
        top: showBelow ? Math.round(rect.bottom + 6) : Math.round(rect.top - 40),
        right: Math.max(12, Math.round(window.innerWidth - rect.right + 14)),
        below: showBelow,
      });
    } else {
      setHoldAnchor({ top: 180, right: 24, below: true });
    }
    if (hidePopupTimerRef.current !== null) {
      window.clearTimeout(hidePopupTimerRef.current);
    }
    hidePopupTimerRef.current = window.setTimeout(() => {
      setHoldAnchor(null);
    }, 1800);
  };

  const beginHoldTimer = () => {
    clearHoldTimer();
    didHoldTriggerRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      if (lockedDirRef.current === 'none' && currentOffsetRef.current === 0) {
        triggerHoldPopup();
      }
    }, HOLD_DELAY_MS);
  };

  const setOffset = (val: number) => {
    currentOffsetRef.current = val;
    setOffsetX(val);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    baseOffsetRef.current = currentOffsetRef.current;
    lockedDirRef.current = 'none';
    setDragging(false);
    beginHoldTimer();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      clearHoldTimer();
      if (holdAnchor) setHoldAnchor(null);
    }

    if (lockedDirRef.current === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        lockedDirRef.current = 'h';
        setDragging(true);
      } else {
        lockedDirRef.current = 'v';
        return;
      }
    }

    if (lockedDirRef.current !== 'h') return;

    const raw = baseOffsetRef.current + dx;
    const clamped = Math.max(-rightRevealPx - 18, Math.min(EDIT_REVEAL_PX + 18, raw));
    setOffset(clamped);
  };

  const handleTouchEnd = () => {
    clearHoldTimer();
    if (startXRef.current === null) return;
    const finalX = currentOffsetRef.current;
    const wasHorizontal = lockedDirRef.current === 'h';

    startXRef.current = null;
    startYRef.current = null;
    lockedDirRef.current = 'none';
    setDragging(false);

    if (!wasHorizontal) return;

    if (finalX > EDIT_REVEAL_PX * 0.5) {
      setOffset(EDIT_REVEAL_PX);
    } else if (finalX < -rightRevealPx * 0.42) {
      setOffset(-rightRevealPx);
    } else {
      setOffset(0);
    }
  };

  const fillPercent =
    liveDays >= 365
      ? 100
      : elapsedMs <= 0
        ? 0
        : Math.max(4, Math.min(100, Math.round((fracDays / level.targetDays) * 1000) / 10));

  const subLabel = habit.archived
    ? 'Archived • Timer paused'
    : formMeta
      ? liveDays >= 365
        ? `Year Legend • Day ${liveDays}`
        : `${formMeta.shortLabel} • Next at ${level.targetDays}d`
      : level.index === 0
        ? `First 7 days • ${level.daysLeft} left`
        : `${level.label} • Now for ${level.targetDays}d`;

  const timerText = habit.archived ? 'Paused' : formatTotalHoursTimer(elapsedMs);
  const holdLabel = formatHoldDaysLabel(elapsedMs);

  return (
    <div
      ref={cardWrapRef}
      className="animate-bar-in relative w-full"
      style={{
        animationDelay: `${Math.min(index * 45, 280)}ms`,
      }}
    >
      {/* Simple floating Hold popup ("2 days+") — portaled to document.body so animate-bar-in & sticky header NEVER trap/clip it! */}
      {holdAnchor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed z-[90] pointer-events-none animate-fade-pop flex flex-col items-end"
            style={{
              top: holdAnchor.top,
              right: holdAnchor.right,
            }}
          >
            {holdAnchor.below && (
              <div className="w-2.5 h-2.5 bg-[#171717] rotate-45 mr-5 -mb-1.5 rounded-[2px]" />
            )}
            <div className="px-3.5 py-1.5 rounded-full bg-[#171717] text-white text-[13px] font-bold tracking-tight shadow-[0_10px_24px_rgba(0,0,0,0.28)] whitespace-nowrap">
              {holdLabel}
            </div>
            {!holdAnchor.below && (
              <div className="w-2.5 h-2.5 bg-[#171717] rotate-45 mr-5 -mt-1.5 rounded-[2px]" />
            )}
          </div>,
          document.body
        )}

      <div
        className="relative w-full rounded-[22px] overflow-hidden"
        style={{ minHeight: '76px' }}
      >
        {/* Revealed swipe actions: LEFT = Edit, RIGHT = Fall + Delete */}
        <div className="absolute inset-0 flex items-stretch justify-between rounded-[22px] overflow-hidden pointer-events-auto">
          <button
            type="button"
            aria-label={`Edit ${habit.title}`}
            onClick={() => {
              hapticTap();
              setOffset(0);
              onEdit(habit);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 bg-sky-500 text-white text-[11px] font-bold transition-opacity ${
              offsetX > 10 ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            style={{ width: EDIT_REVEAL_PX }}
          >
            <Pencil className="w-4 h-4" />
            Edit
          </button>

          <div
            className={`flex items-stretch transition-opacity ${
              offsetX < -10 ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {!habit.archived && (
              <button
                type="button"
                aria-label={`Log fall for ${habit.title}`}
                onClick={() => {
                  hapticTap();
                  setOffset(0);
                  onPressFall(habit);
                }}
                className="flex flex-col items-center justify-center gap-0.5 bg-amber-500 text-white text-[11px] font-bold active:brightness-95"
                style={{ width: FALL_ACTION_PX }}
              >
                <RotateCcw className="w-4 h-4" />
                Fall
              </button>
            )}
            <button
              type="button"
              aria-label={`Delete ${habit.title}`}
              onClick={() => {
                hapticTap();
                setOffset(0);
                onRequestDelete(habit);
              }}
              className="flex flex-col items-center justify-center gap-0.5 bg-rose-500 text-white text-[11px] font-bold active:brightness-95"
              style={{ width: DELETE_ACTION_PX }}
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>

        {/* Sliding foreground card */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onMouseDown={() => {
            lockedDirRef.current = 'none';
            beginHoldTimer();
          }}
          onMouseUp={clearHoldTimer}
          onMouseLeave={clearHoldTimer}
          onContextMenu={(e) => {
            e.preventDefault();
            triggerHoldPopup();
          }}
          className={`relative w-full rounded-[22px] overflow-hidden bg-white select-none ${
            formMeta
              ? `shadow-saiyan ring-2 ${formMeta.borderClass}`
              : 'border border-neutral-200/70 shadow-card'
          }`}
          style={{
            minHeight: '76px',
            transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
            transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Dynamic continuous progress bar fill */}
          <div
            className={`absolute inset-y-0 left-0 transition-[width] duration-700 ease-out ${
              formMeta ? formMeta.barClass : ''
            }`}
            style={{
              width: `${fillPercent}%`,
              backgroundColor: isSaiyan ? undefined : color.fill,
              borderRadius: '21px',
            }}
          />

          {isSaiyan && (
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                background:
                  'radial-gradient(ellipse at 18% 50%, rgba(255,255,255,0.85), transparent 55%), radial-gradient(ellipse at 86% 20%, rgba(255,255,255,0.65), transparent 45%)',
              }}
            />
          )}

          {/* Content overlay */}
          <button
            type="button"
            onClick={() => {
              if (didHoldTriggerRef.current) {
                didHoldTriggerRef.current = false;
                return;
              }
              if (currentOffsetRef.current !== 0) {
                setOffset(0);
                return;
              }
              onOpenDetail(habit);
            }}
            className="relative z-10 w-full flex items-center justify-between gap-3 px-4 py-3 min-h-[76px] text-left active:scale-[0.99] transition-transform"
          >
            {/* Left: icon + title + concise tier */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: isSaiyan
                    ? 'rgba(255, 255, 255, 0.72)'
                    : hasRedFlame
                      ? 'rgba(254, 226, 226, 0.92)'
                      : fillPercent > 0
                        ? 'rgba(255, 255, 255, 0.65)'
                        : '#F3F4F6',
                  color: isSaiyan
                    ? '#92400E'
                    : hasRedFlame
                      ? '#DC2626'
                      : fillPercent > 0
                        ? color.iconTint
                        : '#6B7280',
                }}
              >
                {isSaiyan ? (
                  <Zap className="w-5 h-5 fill-amber-400 text-amber-700" />
                ) : hasRedFlame ? (
                  <img
                    src="/icons/flame.png"
                    alt="Red Flame"
                    className="w-[22px] h-[22px] object-contain animate-fire-flicker drop-shadow-[0_2px_6px_rgba(239,68,68,0.45)]"
                  />
                ) : (
                  <HabitIconGlyph icon={habit.icon} days={liveDays} className="w-[20px] h-[20px]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p
                    className="text-[15.5px] font-semibold leading-tight truncate"
                    style={{ color: isSaiyan ? '#3D2200' : color.text }}
                  >
                    {habit.title}
                  </p>
                  {formMeta && (
                    <span
                      className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase"
                      style={{ backgroundColor: formMeta.badgeBg, color: formMeta.badgeText }}
                    >
                      {formMeta.shortLabel}
                    </span>
                  )}
                </div>
                <p
                  className="text-[11.5px] font-medium mt-0.5 truncate"
                  style={{
                    color: isSaiyan
                      ? 'rgba(61,34,0,0.75)'
                      : fillPercent > 35
                        ? 'rgba(23,23,23,0.62)'
                        : '#737373',
                  }}
                >
                  {subLabel}
                </p>
              </div>
            </div>

            {/* Right: Crisp modern geometric HH:MM:SS timer + X/Y underneath */}
            <div className="text-right shrink-0 pl-1 pr-0.5">
              <p
                className="font-sans font-semibold text-[18.5px] leading-none tracking-[0.01em] tabular-nums"
                style={{ color: isSaiyan ? '#451A03' : '#171717' }}
              >
                {timerText}
              </p>
              <p
                className="text-[11px] font-semibold leading-none tabular-nums mt-1.5"
                style={{
                  color: isSaiyan
                    ? 'rgba(69,26,3,0.72)'
                    : 'rgba(64,64,64,0.62)',
                }}
              >
                {liveDays}
                <span className="opacity-65">
                  /{liveDays >= 365 ? '365+' : level.targetDays}
                </span>
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
