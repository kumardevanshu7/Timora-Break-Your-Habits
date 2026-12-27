import React, { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  isSameMonth,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Flame, Sparkles, Trophy, Zap } from 'lucide-react';
import { getHabitSaiyanForm, getLevelInfo } from '../config/levels';
import { getPastelColor } from '../config/colors';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { CharacterGender } from '../config/evolution';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { Habit } from '../types';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';

interface CalendarViewProps {
  habits: Habit[];
  today: Date;
  overallStatus: OverallLevelStatus;
  gender: CharacterGender;
  hasLastWeekRecap?: boolean;
  onOpenLastWeekRecap?: () => void;
  onSelectHabit: (habit: Habit) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  habits,
  today,
  overallStatus,
  gender,
  hasLastWeekRecap = false,
  onOpenLastWeekRecap,
  onSelectHabit,
}) => {
  const [viewedMonth, setViewedMonth] = useState<Date>(() => startOfMonth(today));
  const currentMonthStart = startOfMonth(today);
  const canGoNext = !isSameMonth(viewedMonth, currentMonthStart) && viewedMonth < currentMonthStart;

  const monthKey = format(viewedMonth, 'yyyy-MM');
  const { days, leadingEmpty } = useMemo(() => {
    const start = startOfMonth(viewedMonth);
    const end = endOfMonth(viewedMonth);
    return {
      days: eachDayOfInterval({ start, end }),
      leadingEmpty: getDay(start),
    };
  }, [monthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const dayActivityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of habits) {
      const uniqueDates = new Set(h.checkedDates);
      for (const dateStr of uniqueDates) {
        map.set(dateStr, (map.get(dateStr) ?? 0) + 1);
      }
    }
    return map;
  }, [habits]);

  const { totalDays, saiyanCount, bestStreak } = useMemo(() => {
    let total = 0;
    let saiyan = 0;
    let best = 0;
    for (const h of habits) {
      total += h.days;
      if (getLevelInfo(h.days).isSuperSaiyan) saiyan += 1;
      if (h.bestDays > best) best = h.bestDays;
    }
    return { totalDays: total, saiyanCount: saiyan, bestStreak: best };
  }, [habits]);

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Character Evolution summary banner */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-wider text-emerald-700">
            Journey Snapshot • Lv {overallStatus.level}/100
          </p>
          <h2 className="font-serif text-[26px] leading-tight text-[#171717] mt-0.5">
            {totalDays} clean days
          </h2>
          <p className="text-[12.5px] text-neutral-600 mt-0.5">
            Every bar grows together — zero reset on level-up.
          </p>
          {hasLastWeekRecap && onOpenLastWeekRecap && (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onOpenLastWeekRecap();
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-bold active:scale-95 transition-transform"
            >
              <Sparkles className="w-3 h-3 text-amber-300" />
              Last week
            </button>
          )}
        </div>
        <EvolutionCharacter
          stage={overallStatus.evolution}
          gender={gender}
          size={92}
        />
      </div>

      {/* Stat pills */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[#FFF4A3]/75 border border-amber-200/60 p-3 text-center">
          <Flame className="w-[18px] h-[18px] text-amber-700 mx-auto" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {bestStreak}d
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-700">Best Run</p>
        </div>
        <div className="rounded-2xl bg-[#C2EAFF]/75 border border-sky-200/60 p-3 text-center">
          <Trophy className="w-[18px] h-[18px] text-sky-700 mx-auto" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {habits.length}
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-700">Active Bars</p>
        </div>
        <div className="rounded-2xl bg-[#FFE2AE]/80 border border-amber-300/70 p-3 text-center">
          <Zap className="w-[18px] h-[18px] text-amber-700 mx-auto fill-amber-400" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {saiyanCount}
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-700">Super Saiyan</p>
        </div>
      </div>

      {/* Monthly heatmap with Previous / Next Month browsing */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => {
              hapticTap();
              setViewedMonth((m) => startOfMonth(subMonths(m, 1)));
            }}
            className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center active:scale-95 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <h3 className="text-[15px] font-bold text-[#171717]">
              {format(viewedMonth, 'MMMM yyyy')}
            </h3>
            <span className="text-[10.5px] font-semibold text-neutral-500">
              Daily check-ins
            </span>
          </div>
          <button
            type="button"
            aria-label="Next month"
            disabled={!canGoNext}
            onClick={() => {
              hapticTap();
              setViewedMonth((m) => startOfMonth(addMonths(m, 1)));
            }}
            className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center active:scale-95 transition disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center mb-1.5">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="text-[10.5px] font-bold text-neutral-500">
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingEmpty }).map((_, i) => (
            <div key={`empty-${i}`} className="h-9" />
          ))}
          {days.map((day) => {
            const iso = format(day, 'yyyy-MM-dd');
            const count = dayActivityMap.get(iso) ?? 0;
            const total = Math.max(1, habits.length);
            const ratio = count / total;
            const isToday = isSameDay(day, today);

            let bg = '#F5F5F4';
            if (count > 0) {
              if (ratio >= 0.8) bg = '#86EFAC';
              else if (ratio >= 0.45) bg = '#BBF7D0';
              else bg = '#DCFCE7';
            }

            return (
              <div
                key={iso}
                role="img"
                aria-label={`${format(day, 'MMMM d, yyyy')}, ${count} of ${habits.length} habits checked in`}
                className={`h-9 rounded-xl flex items-center justify-center text-[12px] font-bold tabular-nums transition ${
                  isToday ? 'ring-2 ring-[#171717] ring-offset-1' : ''
                }`}
                style={{
                  backgroundColor: bg,
                  color: count > 0 ? '#14532D' : '#57534E',
                }}
              >
                {format(day, 'd')}
              </div>
            );
          })}
        </div>
      </div>

      {/* Habit level overview list with consistent SSJ3/Blue/Rose gradients */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card space-y-2.5">
        <h3 className="text-[14.5px] font-bold text-[#171717] mb-1">
          Level Progress Overview
        </h3>
        {habits.length === 0 ? (
          <p className="text-[13px] text-neutral-600">Add a habit to see progress here.</p>
        ) : (
          habits.map((h) => {
            const lvl = getLevelInfo(h.days);
            const col = getPastelColor(h.colorId);
            const form = getHabitSaiyanForm(h.days);
            const formMeta = form !== 'none' ? SAIYAN_FORM_META[form] : null;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectHabit(h)}
                className="w-full text-left p-2.5 rounded-2xl hover:bg-neutral-50 transition flex items-center gap-3"
              >
                <div
                  className={`w-3 h-10 rounded-full shrink-0 ${
                    formMeta ? formMeta.barClass : ''
                  }`}
                  style={formMeta ? undefined : { backgroundColor: col.fill }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold truncate text-[#171717]">
                      {h.title}
                    </p>
                    <span className="text-[11.5px] font-bold text-neutral-600 tabular-nums shrink-0">
                      {formMeta ? `${formMeta.shortLabel} ⚡` : `${h.days}/${lvl.targetDays}d`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 mt-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        formMeta ? formMeta.barClass : ''
                      }`}
                      style={{
                        width: `${h.days >= 365 ? 100 : h.days === 0 ? 0 : Math.max(8, Math.round(lvl.barRatio * 100))}%`,
                        backgroundColor: formMeta ? undefined : col.fill,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
