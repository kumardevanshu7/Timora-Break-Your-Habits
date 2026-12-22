import React from 'react';
import { Check, Zap } from 'lucide-react';
import { getPastelColor } from '../config/colors';
import { getHabitIcon } from '../config/icons';
import { getHabitSaiyanForm, getLevelInfo } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { Habit } from '../types';

interface HabitBarCardProps {
  habit: Habit;
  isCheckedToday: boolean;
  index: number;
  onToggleCheck: (habit: Habit) => void;
  onOpenDetail: (habit: Habit) => void;
}

/**
 * Horizontal rounded pastel habit bar inspired by pic 1.
 * Shows cumulative progress on the SAME bar as levels expand:
 * 7 -> 9 -> 11 -> 17 -> 21 -> 37 -> 43 -> 50 (Super Saiyan!).
 */
export const HabitBarCard: React.FC<HabitBarCardProps> = ({
  habit,
  isCheckedToday,
  index,
  onToggleCheck,
  onOpenDetail,
}) => {
  const color = getPastelColor(habit.colorId);
  const Icon = getHabitIcon(habit.icon);
  const level = getLevelInfo(habit.days);
  const saiyanForm = getHabitSaiyanForm(habit.days);
  const formMeta = saiyanForm !== 'none' ? SAIYAN_FORM_META[saiyanForm] : null;
  const isSaiyan = level.isSuperSaiyan;

  // Consistent proportional progress fill across card & detail sheet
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
      className={`animate-bar-in relative w-full rounded-[22px] overflow-hidden transition-transform ${
        formMeta
          ? `shadow-saiyan ring-2 ${formMeta.borderClass}`
          : 'border border-neutral-200/70 bg-white shadow-card'
      }`}
      style={{
        animationDelay: `${Math.min(index * 50, 320)}ms`,
        minHeight: '72px',
      }}
    >
      {/* Dynamic horizontal progress fill layer — clean matte pastel fill (no harsh shimmer stripe!) */}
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

      {/* Subtle hairline lightning glint for Super Saiyan bars */}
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
        {/* Left clickable area: icon chip + title + level line */}
        <button
          type="button"
          onClick={() => onOpenDetail(habit)}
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
            {isSaiyan ? <Zap className="w-5 h-5 fill-amber-400 text-amber-700" /> : <Icon className="w-[19px] h-[19px]" />}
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

        {/* Right side: fraction counter (pic 1 style) + circular check button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenDetail(habit)}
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
                  ? `Undo today check-in for ${habit.title}`
                  : `Check in clean day for ${habit.title}`
              }
              onClick={(e) => {
                e.stopPropagation();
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
  );
};
