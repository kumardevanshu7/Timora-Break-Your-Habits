import React, { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { Check, Flame, Sparkles, Trophy } from 'lucide-react';
import { getLevelInfo } from '../config/levels';
import type { Habit } from '../types';
import { hapticTap } from '../utils/haptics';

interface StreakViewProps {
  habits: Habit[];
  todayDate: Date;
  todayISO: string;
  onToggleCheck: (habit: Habit) => void;
  onOpenDetail: (habit: Habit) => void;
}

/**
 * Animated Fire Streak Screen unlocked once a NoFap / retention habit reaches Day 9+.
 * Inspired by bold minimalist streak counters with a glowing 7-day rolling pill strip.
 */
export const StreakView: React.FC<StreakViewProps> = ({
  habits,
  todayDate,
  todayISO,
  onToggleCheck,
  onOpenDetail,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const habit = useMemo(() => {
    if (habits.length === 0) return null;
    return habits.find((h) => h.id === selectedId) ?? habits[0];
  }, [habits, selectedId]);

  const weekStrip = useMemo(() => {
    if (!habit) return [];
    const set = new Set(habit.checkedDates);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(todayDate, i - 6);
      const iso = format(d, 'yyyy-MM-dd');
      const checked = set.has(iso);
      return {
        iso,
        label: format(d, 'EEEEEE'), // Sa Su Mo Tu We Th Fr
        checked,
        isToday: iso === todayISO,
      };
    });
  }, [habit, todayDate, todayISO]);

  // Compute contiguous glowing pill runs in the 7-day strip (just like Pic 6!)
  const streakRuns = useMemo(() => {
    const runs: Array<{ start: number; end: number }> = [];
    let start = -1;
    weekStrip.forEach((day, idx) => {
      if (day.checked && start === -1) start = idx;
      if (!day.checked && start !== -1) {
        runs.push({ start, end: idx - 1 });
        start = -1;
      }
    });
    if (start !== -1) runs.push({ start, end: weekStrip.length - 1 });
    return runs;
  }, [weekStrip]);

  if (!habit) {
    return (
      <div className="pt-8 text-center">
        <p className="text-[14px] text-neutral-600">
          Keep a clean streak of 9+ days to unlock your Fire Streak view.
        </p>
      </div>
    );
  }

  const level = getLevelInfo(habit.days);
  const isCheckedToday = habit.checkedDates.includes(todayISO);
  const weekCheckedCount = weekStrip.filter((d) => d.checked).length;

  return (
    <div className="pt-1 pb-24 space-y-3.5 animate-fade-pop">
      {/* Multi-habit selector pills if more than one NoFap habit is unlocked */}
      {habits.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 justify-center">
          {habits.map((h) => {
            const active = h.id === habit.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  setSelectedId(h.id);
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-bold border transition active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-[#FF9600] to-[#FF4B4B] text-white border-transparent shadow-sm'
                    : 'bg-white text-neutral-700 border-neutral-200'
                }`}
              >
                {h.title} • {h.days}d
              </button>
            );
          })}
        </div>
      )}

      {/* Main Hero Fire Streak Card */}
      <div className="rounded-[30px] bg-gradient-to-b from-[#FFFDF9] via-[#FFFFFF] to-[#FFF6EC] border border-orange-200/75 px-5 pt-5 pb-5 text-center shadow-[0_18px_46px_rgba(249,115,22,0.12)] relative overflow-hidden">
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-amber-300/25 blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100/90 text-orange-800 text-[10.5px] font-extrabold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Fire Streak Unlocked • {habit.title}
        </div>

        {/* Big Animated Glowing Flame Mark (Pic 6 inspired!) */}
        <div className="relative mx-auto w-[118px] h-[118px] flex items-center justify-center my-0.5">
          <div className="absolute bottom-1.5 w-20 h-4 rounded-full bg-amber-300/60 blur-sm animate-fire-glow" />
          <svg
            viewBox="0 0 120 120"
            className="w-[112px] h-[112px] animate-fire-flicker drop-shadow-[0_12px_24px_rgba(255,120,0,0.32)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="timoraBigFlameOuter" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFE047" />
                <stop offset="55%" stopColor="#FFB000" />
                <stop offset="100%" stopColor="#FF8A00" />
              </linearGradient>
              <linearGradient id="timoraBigFlameMid" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FF5252" />
                <stop offset="100%" stopColor="#FF8C00" />
              </linearGradient>
            </defs>
            {/* Outer golden flame crown */}
            <path
              d="M60 12 C48 28, 30 34, 28 58 C26 84, 42 104, 60 104 C82 104, 96 84, 92 56 C89 37, 79 28, 72 20 C70 28, 66 32, 62 32 C65 23, 64 17, 60 12 Z"
              fill="url(#timoraBigFlameOuter)"
            />
            {/* Inner coral-red core flame */}
            <path
              d="M60 36 C51 48, 39 54, 39 70 C39 87, 49 97, 60 97 C73 97, 82 86, 81 69 C80 56, 72 48, 66 41 C65 46, 62 49, 59 49 C61 44, 61 40, 60 36 Z"
              fill="url(#timoraBigFlameMid)"
            />
            {/* White-hot teardrop spark */}
            <path
              d="M60 61 C54 68, 49 73, 49 80 C49 87, 54 91, 60 91 C66 91, 71 87, 71 80 C71 73, 66 68, 60 61 Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        {/* Giant Streak Number */}
        <p className="text-[64px] leading-none font-black tracking-[-0.04em] bg-gradient-to-b from-[#FF9F0A] to-[#FF6A00] bg-clip-text text-transparent tabular-nums">
          {habit.days}
        </p>
        <p className="text-[21px] font-extrabold tracking-tight text-[#FF8A00] -mt-0.5">
          day streak
        </p>

        {/* 7-Day Rolling Pill Strip (Pic 6 style!) */}
        <div className="mt-4 px-1">
          <div className="grid grid-cols-7 gap-0 text-center mb-2">
            {weekStrip.map((d) => (
              <span
                key={d.iso}
                className={`text-[12.5px] font-extrabold ${
                  d.checked ? 'text-[#FF7A00]' : d.isToday ? 'text-[#171717]' : 'text-neutral-400'
                }`}
              >
                {d.label}
              </span>
            ))}
          </div>

          <div className="relative h-11 grid grid-cols-7 items-center">
            {/* Connected glowing orange-red bars behind consecutive checked days */}
            {streakRuns.map((run) => {
              const leftPct = (run.start / 7) * 100;
              const widthPct = ((run.end - run.start + 1) / 7) * 100;
              return (
                <div
                  key={`${run.start}-${run.end}`}
                  className="absolute inset-y-0 rounded-full bg-gradient-to-r from-[#FF9A00] via-[#FF6B1A] to-[#FF4B4B] shadow-[0_6px_16px_rgba(255,107,26,0.34)] border-2 border-[#FFD257]"
                  style={{
                    left: `calc(${leftPct}% + 2px)`,
                    width: `calc(${widthPct}% - 4px)`,
                  }}
                />
              );
            })}

            {weekStrip.map((d) => (
              <div key={d.iso} className="relative z-10 flex items-center justify-center">
                {d.checked ? (
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-white">
                    <Check className="w-5 h-5 stroke-[3.2]" />
                  </span>
                ) : (
                  <span
                    className={`w-7 h-7 rounded-full ${
                      d.isToday
                        ? 'bg-orange-50 border-2 border-dashed border-orange-400'
                        : 'bg-neutral-200/80'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[13.5px] leading-relaxed text-neutral-600 font-medium max-w-[290px] mx-auto">
          {isCheckedToday ? (
            <>
              You earned a <span className="font-extrabold text-[#EA580C]">Perfect Streak</span> —{' '}
              <span className="font-bold text-[#171717]">{habit.days}</span> clean days and{' '}
              <span className="font-bold text-[#171717]">{weekCheckedCount}/7</span> this week!
            </>
          ) : (
            <>
              Don’t break the flame! Check in today to push your streak to{' '}
              <span className="font-extrabold text-[#EA580C]">Day {habit.days + 1}</span>.
            </>
          )}
        </p>

        {/* Quick check-in CTA */}
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onToggleCheck(habit);
          }}
          className={`mt-5 w-full h-12 rounded-full text-[14.5px] font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition ${
            isCheckedToday
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-gradient-to-r from-[#FF9500] to-[#FF4B4B] text-white shadow-[0_12px_24px_rgba(255,94,43,0.34)]'
          }`}
        >
          {isCheckedToday ? (
            <>
              <Check className="w-5 h-5 stroke-[3]" />
              Flame locked in today
            </>
          ) : (
            <>
              <Flame className="w-5 h-5 fill-white" />
              Log today’s clean day
            </>
          )}
        </button>
      </div>

      {/* Next Milestone Card (climbs all the way to 365d!) */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpenDetail(habit);
        }}
        className="w-full rounded-[26px] bg-white border border-neutral-200/80 p-4 shadow-card text-left active:scale-[0.99] transition"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-[18px] h-[18px]" />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-[#171717]">
                {habit.days >= 365 ? '365-Day Year Legend!' : `Next goal: ${level.targetDays} days`}
              </p>
              <p className="text-[11.5px] text-neutral-500">
                {habit.days >= 365
                  ? `You conquered the full year — Day ${habit.days}`
                  : `${level.daysLeft} day${level.daysLeft === 1 ? '' : 's'} left • ${level.label}`}
              </p>
            </div>
          </div>
          <span className="text-[13px] font-extrabold text-orange-600 tabular-nums">
            {habit.days}/{habit.days >= 365 ? '365+' : level.targetDays}
          </span>
        </div>

        <div className="mt-3 h-3 rounded-full bg-orange-50 border border-orange-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FFC107] via-[#FF7A00] to-[#FF3D57] transition-all duration-700"
            style={{
              width: `${habit.days >= 365 ? 100 : Math.max(6, Math.round(level.barRatio * 100))}%`,
            }}
          />
        </div>
      </button>
    </div>
  );
};
