import React, { useEffect, useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { Check, Flame, RotateCcw, Sparkles, Timer, Trophy } from 'lucide-react';
import { getLevelInfo } from '../config/levels';
import type { Habit } from '../types';
import { assetUrl } from '../utils/assetUrl';
import { hapticTap } from '../utils/haptics';
import { formatLiveTimer, getCompletedDaysFromElapsed, getHabitElapsedMs } from '../utils/timer';

interface StreakViewProps {
  habits: Habit[];
  todayDate: Date;
  todayISO: string;
  nowMs: number;
  onPressFall: (habit: Habit) => void;
  onOpenDetail: (habit: Habit) => void;
}

/**
 * Animated Fire Streak Screen unlocked once a NoFap / retention habit reaches Day 9+.
 * Driven live by the real-time 24h quit timer.
 */
export const StreakView: React.FC<StreakViewProps> = ({
  habits,
  todayDate,
  todayISO,
  nowMs,
  onPressFall,
  onOpenDetail,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flameImgFailed, setFlameImgFailed] = useState(false);

  const habit = useMemo(() => {
    if (habits.length === 0) return null;
    return habits.find((h) => h.id === selectedId) ?? habits[0];
  }, [habits, selectedId]);

  useEffect(() => {
    setFlameImgFailed(false);
  }, [habit?.id]);

  const weekStrip = useMemo(() => {
    if (!habit) return [];
    const set = new Set(habit.checkedDates);
    const startDate =
      typeof habit.startedAtMs === 'number' &&
      Number.isFinite(habit.startedAtMs) &&
      habit.startedAtMs > 0
        ? new Date(habit.startedAtMs)
        : null;
    const startDayISO =
      startDate && !Number.isNaN(startDate.getTime())
        ? format(startDate, 'yyyy-MM-dd')
        : '';
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(todayDate, i - 6);
      const iso = format(d, 'yyyy-MM-dd');
      const checked = set.has(iso) && (!startDayISO || iso >= startDayISO);
      return {
        iso,
        label: format(d, 'EEEEEE'), // Sa Su Mo Tu We Th Fr
        fullLabel: format(d, 'EEEE, MMM d'),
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

  const elapsedMs = getHabitElapsedMs(habit, nowMs);
  const liveDays = getCompletedDaysFromElapsed(elapsedMs);
  const level = getLevelInfo(liveDays);
  const weekCheckedCount = weekStrip.filter((d) => d.checked).length;

  return (
    <div className="pt-1 pb-24 space-y-3.5 animate-fade-pop">
      {/* Multi-habit selector pills if more than one NoFap habit is unlocked */}
      {habits.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 justify-center">
          {habits.map((h) => {
            const active = h.id === habit.id;
            const pillDays = getCompletedDaysFromElapsed(getHabitElapsedMs(h, nowMs));
            return (
              <button
                key={h.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  hapticTap();
                  setSelectedId(h.id);
                }}
                className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-bold border transition active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-[#FF9600] to-[#FF4B4B] text-white border-transparent shadow-sm'
                    : 'bg-white text-neutral-700 border-neutral-200'
                }`}
              >
                {h.title} • {pillDays}d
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

        {/* Custom User Red Flame Mark (Unlocked at Day 9!) */}
        <div className="relative mx-auto w-[124px] h-[124px] flex items-center justify-center my-0.5">
          <div className="absolute bottom-1 w-20 h-4 rounded-full bg-red-400/50 blur-md animate-fire-glow" />
          <div className="absolute inset-2 rounded-full bg-red-500/15 blur-2xl animate-fire-glow pointer-events-none" />
          {!flameImgFailed ? (
            <img
              src={assetUrl('icons/flame.png')}
              alt="Red Flame Streak"
              onError={() => setFlameImgFailed(true)}
              className="relative z-10 w-[104px] h-[104px] object-contain animate-fire-flicker drop-shadow-[0_12px_26px_rgba(239,68,68,0.42)]"
            />
          ) : (
            <Flame
              className="relative z-10 w-[86px] h-[86px] text-red-500 fill-orange-500 animate-fire-flicker drop-shadow-[0_12px_26px_rgba(239,68,68,0.42)]"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Giant Streak Number + Live Timer */}
        <p className="text-[64px] leading-none font-black tracking-[-0.04em] bg-gradient-to-b from-[#FF4D4D] to-[#DC2626] bg-clip-text text-transparent tabular-nums">
          {liveDays}
        </p>
        <p className="text-[21px] font-extrabold tracking-tight text-[#DC2626] -mt-0.5">
          day streak
        </p>
        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 font-sans font-bold text-[13.5px] text-orange-700 tabular-nums tracking-[0.01em]">
          <Timer className="w-3.5 h-3.5" />
          {formatLiveTimer(elapsedMs)}
        </div>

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
              <div
                key={d.iso}
                className="relative z-10 flex items-center justify-center"
                role="img"
                aria-label={`${d.fullLabel}: ${d.checked ? 'clean day' : d.isToday ? 'today in progress' : 'not checked'}`}
              >
                {d.checked ? (
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-white">
                    <Check className="w-5 h-5 stroke-[3.2]" aria-hidden="true" />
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
          You earned a <span className="font-extrabold text-[#EA580C]">Live Fire Streak</span> —{' '}
          <span className="font-bold text-[#171717]">{liveDays}</span> clean days running ({weekCheckedCount}/7 this week)!
        </p>

        {/* Live status + Fall button */}
        <div className="mt-4 flex items-center gap-2.5">
          <div className="flex-1 h-11 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5">
            <Flame className="w-4 h-4 fill-orange-500 text-orange-600 animate-fire-flicker" />
            Flame running live
          </div>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onPressFall(habit);
            }}
            className="h-11 px-4 rounded-full bg-white border border-rose-200 text-rose-700 text-[13px] font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Fall
          </button>
        </div>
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
                {liveDays >= 365 ? '365-Day Year Legend!' : `Next goal: ${level.targetDays} days`}
              </p>
              <p className="text-[11.5px] text-neutral-500">
                {liveDays >= 365
                  ? `You conquered the full year — Day ${liveDays}`
                  : `${level.daysLeft} day${level.daysLeft === 1 ? '' : 's'} left • ${level.label}`}
              </p>
            </div>
          </div>
          <span className="text-[13px] font-extrabold text-orange-600 tabular-nums">
            {liveDays}/{liveDays >= 365 ? '365+' : level.targetDays}
          </span>
        </div>

        <div className="mt-3 h-3 rounded-full bg-orange-50 border border-orange-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FFC107] via-[#FF7A00] to-[#FF3D57] transition-all duration-700"
            style={{
              width: `${liveDays >= 365 ? 100 : Math.max(6, Math.round(level.barRatio * 100))}%`,
            }}
          />
        </div>
      </button>
    </div>
  );
};
