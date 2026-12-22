import React, { useRef, useState } from 'react';
import { Check, Pencil, Trash2, Zap } from 'lucide-react';
import { getPastelColor } from '../config/colors';
import { getHabitIcon } from '../config/icons';
import { getHabitSaiyanForm, getLevelInfo } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { Habit } from '../types';
import { hapticTap } from '../utils/haptics';

interface HabitBarCardProps {
  habit: Habit;
  isCheckedToday: boolean;
  index: number;
  onToggleCheck: (habit: Habit) => void;
  onOpenDetail: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

const EDIT_REVEAL_PX = 76;
const DELETE_REVEAL_PX = 82;

/**
 * Horizontal rounded pastel habit bar with buttery touch swipe actions:
 * - Swipe RIGHT -> reveals Edit on the LEFT side
 * - Swipe LEFT  -> reveals Delete on the RIGHT side
 */
export const HabitBarCard: React.FC<HabitBarCardProps> = ({
  habit,
  isCheckedToday,
  index,
  onToggleCheck,
  onOpenDetail,
  onEdit,
  onRequestDelete,
}) => {
  const color = getPastelColor(habit.colorId);
  const Icon = getHabitIcon(habit.icon);
  const level = getLevelInfo(habit.days);
  const saiyanForm = getHabitSaiyanForm(habit.days);
  const formMeta = saiyanForm !== 'none' ? SAIYAN_FORM_META[saiyanForm] : null;
  const isSaiyan = level.isSuperSaiyan;

  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const baseOffsetRef = useRef(0);
  const currentOffsetRef = useRef(0);
  const lockedDirRef = useRef<'none' | 'h' | 'v'>('none');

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
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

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
    const clamped = Math.max(-DELETE_REVEAL_PX - 18, Math.min(EDIT_REVEAL_PX + 18, raw));
    setOffset(clamped);
  };

  const handleTouchEnd = () => {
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
    } else if (finalX < -DELETE_REVEAL_PX * 0.5) {
      setOffset(-DELETE_REVEAL_PX);
    } else {
      setOffset(0);
    }
  };

  const fillPercent =
    habit.days >= 150
      ? 100
      : habit.days === 0
        ? 0
        : Math.max(8, Math.round(level.barRatio * 1000) / 10);

  const subLabel = formMeta
    ? habit.days >= 150
      ? `${formMeta.label} • Day ${habit.days}`
      : `${formMeta.shortLabel} • Next at ${level.targetDays}d`
    : level.index === 0
      ? `First 7 days • ${level.daysLeft} left`
      : `${level.label} • Now for ${level.targetDays} days`;

  return (
    <div
      className="animate-bar-in relative w-full rounded-[22px] overflow-hidden"
      style={{
        animationDelay: `${Math.min(index * 45, 280)}ms`,
        minHeight: '72px',
      }}
    >
      {/* Background revealed actions: LEFT = Edit, RIGHT = Delete */}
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

        <button
          type="button"
          aria-label={`Delete ${habit.title}`}
          onClick={() => {
            hapticTap();
            setOffset(0);
            onRequestDelete(habit);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 bg-rose-500 text-white text-[11px] font-bold transition-opacity ${
            offsetX < -10 ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          style={{ width: DELETE_REVEAL_PX }}
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </div>

      {/* Sliding foreground habit card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className={`relative w-full rounded-[22px] overflow-hidden bg-white ${
          formMeta
            ? `shadow-saiyan ring-2 ${formMeta.borderClass}`
            : 'border border-neutral-200/70 shadow-card'
        }`}
        style={{
          minHeight: '72px',
          transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Dynamic horizontal progress fill layer */}
        <div
          className={`absolute inset-y-0 left-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
        <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 py-3 min-h-[72px]">
          <button
            type="button"
            onClick={() => {
              if (currentOffsetRef.current !== 0) {
                setOffset(0);
                return;
              }
              onOpenDetail(habit);
            }}
            className="flex items-center gap-3 min-w-0 flex-1 text-left active:scale-[0.99] transition-transform"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors"
              style={{
                backgroundColor: isSaiyan
                  ? 'rgba(255, 255, 255, 0.72)'
                  : fillPercent > 0
                    ? 'rgba(255, 255, 255, 0.62)'
                    : '#F3F4F6',
                color: isSaiyan
                  ? '#92400E'
                  : fillPercent > 0
                    ? color.iconTint
                    : '#6B7280',
              }}
            >
              {isSaiyan ? (
                <Zap className="w-5 h-5 fill-amber-400 text-amber-700" />
              ) : (
                <Icon className="w-[19px] h-[19px]" />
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
                    className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold tracking-wider uppercase"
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
                    ? 'rgba(61,34,0,0.78)'
                    : fillPercent > 35
                      ? 'rgba(23,23,23,0.62)'
                      : '#737373',
                }}
              >
                {subLabel}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (currentOffsetRef.current !== 0) {
                  setOffset(0);
                  return;
                }
                onOpenDetail(habit);
              }}
              className="text-right leading-none active:scale-95 transition"
            >
              <span
                className="text-[15px] font-bold tabular-nums"
                style={{ color: isSaiyan ? '#451A03' : '#262626' }}
              >
                {habit.days}
              </span>
              <span
                className="text-[11.5px] font-semibold tabular-nums"
                style={{
                  color: isSaiyan
                    ? 'rgba(69,26,3,0.65)'
                    : 'rgba(64,64,64,0.58)',
                }}
              >
                /{habit.days >= 150 ? '150+' : level.targetDays}
              </span>
            </button>

            {habit.archived ? (
              <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-bold">
                Archived
              </span>
            ) : (
              <button
                type="button"
                aria-label={
                  isCheckedToday
                    ? `Undo check-in for ${habit.title}`
                    : `Check in clean day for ${habit.title}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentOffsetRef.current !== 0) {
                    setOffset(0);
                    return;
                  }
                  onToggleCheck(habit);
                }}
                className={`-m-1 w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 ${
                  isCheckedToday ? 'animate-check-pop' : ''
                }`}
              >
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                  style={
                    isSaiyan
                      ? {
                          backgroundColor: isCheckedToday
                            ? '#B45309'
                            : 'rgba(255,255,255,0.65)',
                          border: '2px solid #92400E',
                          color: isCheckedToday ? '#FEF08A' : '#92400E',
                        }
                      : isCheckedToday
                        ? {
                            backgroundColor: color.accent,
                            border: `2px solid ${color.accent}`,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor:
                              fillPercent >= 90 ? 'rgba(255,255,255,0.72)' : '#FFFFFF',
                            border: `2.5px solid ${
                              habit.days === 0 ? '#D4D4D8' : color.accent
                            }`,
                            color: 'transparent',
                          }
                  }
                >
                  {isCheckedToday && <Check className="w-[18px] h-[18px] stroke-[3]" />}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
