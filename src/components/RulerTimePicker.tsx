import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { Calendar } from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import { formatTotalHoursTimer } from '../utils/timer';

interface RulerTimePickerProps {
  valueMs: number;
  onChangeMs: (nextMs: number) => void;
}

const STEP_MINUTES = 15;
const TOTAL_STEPS = (24 * 60) / STEP_MINUTES; // 96 ticks (00:00 -> 23:45)
const TICK_SPACING_PX = 18; // spacing between consecutive 15-min ticks

function to12HourParts(totalMinutes: number): { label: string; hour24: number; min: number } {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    label: `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`,
    hour24: h24,
    min: m,
  };
}

function formatHour12Short(h24: number): string {
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return String(h12).padStart(2, '0');
}

/**
 * Horizontal tick-ruler clock picker inspired by Pic 3:
 * - Sky-blue date pill + crisp selected time readout
 * - Scrollable horizontal ruler with major hour ticks & 15m minor ticks
 * - Elevated frosted center capsule with blue vertical needle indicator
 * - Supports quick Today / Yesterday / custom date + fine -5m/+5m/Now adjustments
 */
export const RulerTimePicker: React.FC<RulerTimePickerProps> = ({
  valueMs,
  onChangeMs,
}) => {
  const nowRef = useRef(Date.now());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);
  const lastHourRef = useRef<number>(-1);

  const selectedDateObj = useMemo(() => new Date(valueMs), [valueMs]);
  const dateISO = format(selectedDateObj, 'yyyy-MM-dd');
  const todayISO = format(new Date(nowRef.current), 'yyyy-MM-dd');
  const yesterdayISO = format(addDays(new Date(nowRef.current), -1), 'yyyy-MM-dd');

  const selectedMinutes =
    selectedDateObj.getHours() * 60 + selectedDateObj.getMinutes();

  const [isClampedNotice, setIsClampedNotice] = useState(false);

  const emitDateTime = (targetDateISO: string, minutesInDay: number) => {
    const [y, m, d] = targetDateISO.split('-').map(Number);
    const h = Math.floor(minutesInDay / 60);
    const min = minutesInDay % 60;
    const candidate = new Date(y, m - 1, d, h, min, 0, 0).getTime();
    const now = Date.now();
    nowRef.current = now;
    if (candidate > now) {
      setIsClampedNotice(true);
      onChangeMs(now);
    } else {
      setIsClampedNotice(false);
      onChangeMs(candidate);
    }
  };

  // Sync ruler scroll position whenever valueMs changes from date/preset buttons
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const targetScrollLeft = (selectedMinutes / STEP_MINUTES) * TICK_SPACING_PX;
    if (Math.abs(el.scrollLeft - targetScrollLeft) > 8) {
      isProgrammaticRef.current = true;
      el.scrollLeft = targetScrollLeft;
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 80);
    }
    lastHourRef.current = Math.floor(selectedMinutes / 60);
  }, [selectedMinutes, dateISO]);

  const handleRulerScroll = () => {
    const el = scrollRef.current;
    if (!el || isProgrammaticRef.current) return;

    const rawStep = Math.round(el.scrollLeft / TICK_SPACING_PX);
    const clampedStep = Math.max(0, Math.min(TOTAL_STEPS - 1, rawStep));
    const nextMinutes = clampedStep * STEP_MINUTES;
    const nextHour = Math.floor(nextMinutes / 60);

    if (nextHour !== lastHourRef.current) {
      lastHourRef.current = nextHour;
      hapticTap();
    }

    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      emitDateTime(dateISO, nextMinutes);
    }, 35);
  };

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const currentParts = to12HourParts(selectedMinutes);
  const elapsedPreviewMs = Math.max(0, Date.now() - valueMs);
  const pillLabel =
    dateISO === todayISO
      ? 'Today'
      : dateISO === yesterdayISO
        ? 'Yesterday'
        : format(selectedDateObj, 'MMM d, yyyy');

  return (
    <div
      className="rounded-[26px] bg-gradient-to-b from-[#F8FAFC] to-[#FFFFFF] border border-neutral-200/80 p-3.5 shadow-card overflow-hidden"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      data-lenis-prevent
    >
      {/* Quick Date Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          {[
            { label: 'Today', iso: todayISO },
            { label: 'Yesterday', iso: yesterdayISO },
          ].map((btn) => {
            const active = dateISO === btn.iso;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  hapticTap();
                  emitDateTime(btn.iso, selectedMinutes);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition active:scale-95 ${
                  active
                    ? 'bg-[#0A84FF] text-white shadow-sm'
                    : 'bg-white border border-neutral-200 text-neutral-600'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <label className="relative inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-neutral-200 text-[11px] font-bold text-neutral-700 cursor-pointer active:scale-95 transition">
          <Calendar className="w-3 h-3 text-[#0A84FF]" />
          <span>Date</span>
          <input
            type="date"
            aria-label="Pick start date"
            max={todayISO}
            value={dateISO}
            onChange={(e) => {
              if (e.target.value) {
                hapticTap();
                emitDateTime(e.target.value, selectedMinutes);
              }
            }}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>
      </div>

      {/* Header Pill + Crisp Blue Time Readout (Pic 3 style!) */}
      <div className="relative text-center pt-1 pb-2">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -top-1 text-[44px] font-black tracking-[0.14em] text-neutral-200/50 select-none pointer-events-none leading-none"
        >
          CLOCK
        </span>
        <div className="relative z-10 inline-flex items-center px-3.5 py-1 rounded-full bg-[#0A84FF] text-white text-[11.5px] font-extrabold shadow-[0_6px_16px_rgba(10,132,255,0.3)]">
          {pillLabel}
        </div>
        <p className="relative z-10 mt-1.5 text-[18px] font-extrabold text-[#0A84FF] tracking-tight tabular-nums">
          {currentParts.label}
        </p>
      </div>

      {/* Horizontal Tick Ruler with Frosted Center Capsule & Blue Needle */}
      <div className="relative h-[106px] my-1 select-none">
        {/* Left & Right edge fades */}
        <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#FAFBFD] to-transparent z-20 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#FAFBFD] to-transparent z-20 pointer-events-none" />

        {/* Fixed Elevated Center Capsule + Blue Needle (Pic 3 centerpiece!) */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-0.5 bottom-0.5 w-[50px] rounded-[18px] bg-white border border-sky-100/90 shadow-[0_8px_24px_rgba(15,23,42,0.1)] z-10 pointer-events-none flex flex-col items-center justify-center"
        >
          <div className="w-[2.5px] h-10 rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.5)]" />
        </div>

        {/* Scrollable Ruler Track */}
        <div
          ref={scrollRef}
          onScroll={handleRulerScroll}
          className="relative z-20 h-full overflow-x-auto no-scrollbar flex items-center snap-x snap-mandatory"
          style={{
            WebkitOverflowScrolling: 'touch',
            paddingLeft: 'calc(50% - 9px)',
            paddingRight: 'calc(50% - 9px)',
          }}
        >
          {Array.from({ length: TOTAL_STEPS }, (_, idx) => {
            const mins = idx * STEP_MINUTES;
            const isMajor = mins % 60 === 0;
            const h24 = Math.floor(mins / 60);
            const isNearSelected = Math.abs(mins - selectedMinutes) < STEP_MINUTES;

            return (
              <button
                key={idx}
                type="button"
                aria-label={`Select ${to12HourParts(mins).label}`}
                onClick={() => {
                  hapticTap();
                  emitDateTime(dateISO, mins);
                }}
                style={{ width: TICK_SPACING_PX }}
                className="shrink-0 h-full flex flex-col items-center justify-between py-2.5 snap-center"
              >
                {/* Top 24h Hour Label */}
                <span
                  className={`text-[12px] font-bold tabular-nums leading-none h-3.5 transition-colors ${
                    isMajor
                      ? isNearSelected
                        ? 'text-[#0A84FF]'
                        : 'text-neutral-500'
                      : 'opacity-0'
                  }`}
                >
                  {isMajor ? String(h24).padStart(2, '0') : '00'}
                </span>

                {/* Tick Line */}
                <span
                  className={`block rounded-full transition-colors ${
                    isNearSelected
                      ? 'w-[2px] h-8 opacity-0'
                      : isMajor
                        ? 'w-[2px] h-9 bg-neutral-400/75'
                        : 'w-[1.5px] h-4 bg-neutral-300/90'
                  }`}
                />

                {/* Bottom 12h Label */}
                <span
                  className={`text-[12px] font-semibold tabular-nums leading-none h-3.5 transition-colors ${
                    isMajor
                      ? isNearSelected
                        ? 'text-neutral-700'
                        : 'text-neutral-400'
                      : 'opacity-0'
                  }`}
                >
                  {isMajor ? formatHour12Short(h24) : '00'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Summary + Fine Minute Adjusters */}
      <div className="mt-2 pt-2.5 border-t border-neutral-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13.5px] font-extrabold text-[#171717] tabular-nums leading-tight">
            {currentParts.label}
          </p>
          <p className="text-[10.5px] font-semibold text-neutral-500 tabular-nums mt-0.5 truncate">
            {isClampedNotice
              ? 'Clamped to current time'
              : `Timer starts at ${formatTotalHoursTimer(elapsedPreviewMs)}`}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              const next = Math.max(0, valueMs - 5 * 60 * 1000);
              setIsClampedNotice(false);
              onChangeMs(next);
            }}
            className="h-7 px-2 rounded-full bg-white border border-neutral-200 text-[10.5px] font-bold text-neutral-700 active:scale-95 transition"
          >
            −5m
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              const next = Math.min(Date.now(), valueMs + 5 * 60 * 1000);
              setIsClampedNotice(false);
              onChangeMs(next);
            }}
            className="h-7 px-2 rounded-full bg-white border border-neutral-200 text-[10.5px] font-bold text-neutral-700 active:scale-95 transition"
          >
            +5m
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              const now = Date.now();
              nowRef.current = now;
              setIsClampedNotice(false);
              onChangeMs(now);
            }}
            className="h-7 px-2.5 rounded-full bg-[#0A84FF]/10 text-[#0A84FF] text-[10.5px] font-extrabold active:scale-95 transition"
          >
            Now
          </button>
        </div>
      </div>
    </div>
  );
};
