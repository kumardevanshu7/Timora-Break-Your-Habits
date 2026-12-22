import React, { useMemo } from 'react';
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  startOfMonth,
} from 'date-fns';
import { Flame, Trophy, Zap } from 'lucide-react';
import { getLevelInfo } from '../config/levels';
import { getPastelColor } from '../config/colors';
import type { Habit, SaiyanForm } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { SAIYAN_FORM_META } from '../config/mascotAssets';

interface CalendarViewProps {
  habits: Habit[];
  isSuperSaiyanLogo: boolean;
  activeForm: SaiyanForm;
  onSelectHabit: (habit: Habit) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  habits,
  isSuperSaiyanLogo,
  activeForm,
  onSelectHabit,
}) => {
  const today = useMemo(() => new Date(), []);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingEmpty = getDay(monthStart); // 0=Sun

  const dayActivityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of habits) {
      for (const dateStr of h.checkedDates) {
        map.set(dateStr, (map.get(dateStr) ?? 0) + 1);
      }
    }
    return map;
  }, [habits]);

  const totalDays = habits.reduce((acc, h) => acc + h.days, 0);
  const saiyanCount = habits.filter((h) => getLevelInfo(h.days).isSuperSaiyan).length;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.bestDays), 0);

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Mascot summary banner */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-wider text-emerald-700">
            Journey Snapshot
          </p>
          <h2 className="font-serif text-[26px] leading-tight text-[#171717] mt-0.5">
            {totalDays} clean days
          </h2>
          <p className="text-[12.5px] text-neutral-500 mt-0.5">
            Every bar grows together — zero reset on level-up.
          </p>
        </div>
        <CloudBallMascot
          variant={
            activeForm !== 'none'
              ? SAIYAN_FORM_META[activeForm].variant
              : isSuperSaiyanLogo || saiyanCount > 0
                ? 'saiyan'
                : 'proud'
          }
          saiyanForm={activeForm !== 'none' ? activeForm : isSuperSaiyanLogo ? 'ssj1' : 'none'}
          size={94}
        />
      </div>

      {/* Stat pills */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[#FFF4A3]/75 border border-amber-200/60 p-3 text-center">
          <Flame className="w-4.5 h-4.5 text-amber-700 mx-auto" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {bestStreak}d
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-600">Best Run</p>
        </div>
        <div className="rounded-2xl bg-[#C2EAFF]/75 border border-sky-200/60 p-3 text-center">
          <Trophy className="w-4.5 h-4.5 text-sky-700 mx-auto" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {habits.length}
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-600">Active Bars</p>
        </div>
        <div className="rounded-2xl bg-[#FFE2AE]/80 border border-amber-300/70 p-3 text-center">
          <Zap className="w-4.5 h-4.5 text-amber-700 mx-auto fill-amber-400" />
          <p className="text-[20px] font-extrabold text-[#171717] tabular-nums mt-1">
            {saiyanCount}
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-600">Super Saiyan</p>
        </div>
      </div>

      {/* Monthly heatmap */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[15px] font-bold text-[#171717]">
            {format(today, 'MMMM yyyy')}
          </h3>
          <span className="text-[11px] font-semibold text-neutral-400">
            Daily check-ins
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center mb-1.5">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="text-[10.5px] font-bold text-neutral-400">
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
                className={`h-9 rounded-xl flex items-center justify-center text-[12px] font-bold tabular-nums transition ${
                  isToday ? 'ring-2 ring-[#171717] ring-offset-1' : ''
                }`}
                style={{
                  backgroundColor: bg,
                  color: count > 0 ? '#14532D' : '#78716C',
                }}
              >
                {format(day, 'd')}
              </div>
            );
          })}
        </div>
      </div>

      {/* Habit level overview list */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card space-y-2.5">
        <h3 className="text-[14.5px] font-bold text-[#171717] mb-1">
          Level Progress Overview
        </h3>
        {habits.length === 0 ? (
          <p className="text-[13px] text-neutral-500">Add a habit to see progress here.</p>
        ) : (
          habits.map((h) => {
            const lvl = getLevelInfo(h.days);
            const col = getPastelColor(h.colorId);
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectHabit(h)}
                className="w-full text-left p-2.5 rounded-2xl hover:bg-neutral-50 transition flex items-center gap-3"
              >
                <div
                  className={`w-3 h-10 rounded-full shrink-0 ${
                    lvl.isSuperSaiyan ? 'saiyan-bar-gradient' : ''
                  }`}
                  style={lvl.isSuperSaiyan ? undefined : { backgroundColor: col.fill }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold truncate text-[#171717]">
                      {h.title}
                    </p>
                    <span className="text-[11.5px] font-bold text-neutral-600 tabular-nums shrink-0">
                      {lvl.isSuperSaiyan ? 'SSJ ⚡' : `${h.days}/${lvl.targetDays}d`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 mt-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        lvl.isSuperSaiyan ? 'saiyan-bar-gradient' : ''
                      }`}
                      style={{
                        width: `${lvl.isSuperSaiyan ? 100 : Math.max(4, lvl.barRatio * 100)}%`,
                        backgroundColor: lvl.isSuperSaiyan ? undefined : col.fill,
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
