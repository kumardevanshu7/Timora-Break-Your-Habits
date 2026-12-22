import React, { useEffect, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { Calendar } from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import { formatTotalHoursTimer } from '../utils/timer';

interface RulerTimePickerProps {
  valueMs: number;
  onChangeMs: (nextMs: number) => void;
}

interface SingleRulerProps {
  label: string;
  count: number;
  value: number;
  accent?: string;
  spacingPx?: number;
  onChange: (nextVal: number) => void;
  formatTick?: (v: number) => string;
  majorEvery?: number;
}

const SingleHorizontalRuler: React.FC<SingleRulerProps> = ({
  label,
  count,
  value,
  accent = '#0A84FF',
  spacingPx = 30,
  onChange,
  formatTick = (v) => String(v).padStart(2, '0'),
  majorEvery = 5,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef(false);
  const scrollIdleRef = useRef<number | null>(null);
  const lastHapticRef = useRef(value);

  // Sync ruler scroll position when value changes externally (e.g. "Now" / "Yesterday" / tap)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || isUserScrollingRef.current) return;
    const targetLeft = value * spacingPx;
    if (Math.abs(el.scrollLeft - targetLeft) > 3) {
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
    lastHapticRef.current = value;
  }, [value, spacingPx]);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      if (scrollIdleRef.current !== null) window.clearTimeout(scrollIdleRef.current);
    };
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    isUserScrollingRef.current = true;

    const raw = Math.round(el.scrollLeft / spacingPx);
    const next = Math.max(0, Math.min(count - 1, raw));

    if (next !== lastHapticRef.current) {
      lastHapticRef.current = next;
      hapticTap();
    }

    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      onChange(next);
    }, 20);

    if (scrollIdleRef.current !== null) window.clearTimeout(scrollIdleRef.current);
    scrollIdleRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
    }, 180);
  };

  return (
    <div className="flex items-center gap-2">
      {/* Compact axis badge */}
      <div className="w-10 shrink-0 text-left">
        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-neutral-500 block leading-none">
          {label}
        </span>
        <span
          className="text-[14px] font-bold tabular-nums leading-tight block mt-0.5"
          style={{ color: accent }}
        >
          {formatTick(value)}
        </span>
      </div>

      {/* Independent Horizontal Tick Track */}
      <div className="relative flex-1 h-[50px] rounded-2xl bg-white border border-neutral-200/75 overflow-hidden select-none">
        {/* Soft left/right fade masks */}
        <div className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-white to-transparent z-20 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white to-transparent z-20 pointer-events-none" />

        {/* Fixed Elevated Center Capsule + Needle */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-1 bottom-1 w-[34px] rounded-xl bg-sky-50/75 border border-sky-200/80 shadow-sm z-10 pointer-events-none flex flex-col items-center justify-end pb-1"
        >
          <div
            className="w-[2.5px] h-3.5 rounded-full"
            style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}66` }}
          />
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="relative z-20 h-full overflow-x-auto no-scrollbar flex items-center snap-x snap-mandatory"
          style={{
            WebkitOverflowScrolling: 'touch',
            paddingLeft: `calc(50% - ${spacingPx / 2}px)`,
            paddingRight: `calc(50% - ${spacingPx / 2}px)`,
          }}
        >
          {Array.from({ length: count }, (_, idx) => {
            const isSelected = idx === value;
            const isMajor = idx % majorEvery === 0;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`${label} ${formatTick(idx)}`}
                onClick={() => {
                  hapticTap();
                  isUserScrollingRef.current = false;
                  onChange(idx);
                }}
                style={{ width: spacingPx }}
                className="shrink-0 h-full flex flex-col items-center justify-between pt-1.5 pb-1.5 snap-center"
              >
                <span
                  className={`text-[11px] tabular-nums leading-none transition-colors ${
                    isSelected
                      ? 'font-bold'
                      : isMajor
                        ? 'font-semibold text-neutral-500'
                        : 'font-medium text-neutral-400'
                  }`}
                  style={isSelected ? { color: accent } : undefined}
                >
                  {formatTick(idx)}
                </span>
                <span
                  className={`block rounded-full transition-opacity ${
                    isSelected
                      ? 'opacity-0 w-[2px] h-3'
                      : isMajor
                        ? 'w-[1.8px] h-3.5 bg-neutral-400/80'
                        : 'w-[1.2px] h-2 bg-neutral-300'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Independent Multi-Track Horizontal Ruler Clock Picker:
 * - Separate HOUR (00-23), MINUTE (00-59), and SECOND (00-59) sliders — NEVER locked together!
 * - Smoothly shifts Today -> Yesterday automatically if chosen time is ahead of current clock,
 *   so sliders never fight or clamp back while dragging!
 */
export const RulerTimePicker: React.FC<RulerTimePickerProps> = ({
  valueMs,
  onChangeMs,
}) => {
  const [dateISO, setDateISO] = useState(() => format(new Date(valueMs), 'yyyy-MM-dd'));
  const [hour, setHour] = useState(() => new Date(valueMs).getHours());
  const [minute, setMinute] = useState(() => new Date(valueMs).getMinutes());
  const [second, setSecond] = useState(() => new Date(valueMs).getSeconds());
  const [autoShiftedYesterday, setAutoShiftedYesterday] = useState(false);

  const lastExternalMsRef = useRef(valueMs);

  // Sync local axes only when parent pushes a genuinely different habit (e.g. opening Edit sheet)
  useEffect(() => {
    if (Math.abs(valueMs - lastExternalMsRef.current) > 2000) {
      const d = new Date(valueMs);
      setDateISO(format(d, 'yyyy-MM-dd'));
      setHour(d.getHours());
      setMinute(d.getMinutes());
      setSecond(d.getSeconds());
      setAutoShiftedYesterday(false);
      lastExternalMsRef.current = valueMs;
    }
  }, [valueMs]);

  const nowDate = new Date();
  const todayISO = format(nowDate, 'yyyy-MM-dd');
  const yesterdayISO = format(addDays(nowDate, -1), 'yyyy-MM-dd');

  const commit = (nextDateISO: string, h: number, m: number, s: number) => {
    const [y, mo, d] = nextDateISO.split('-').map(Number);
    let effectiveDateISO = nextDateISO;
    let candidate = new Date(y, mo - 1, d, h, m, s, 0).getTime();
    const nowMs = Date.now();
    let shifted = false;

    // Never freeze/clamp the user's sliders! If they pick a time ahead of Now on Today,
    // gracefully shift the effective start date to Yesterday so the sliders move freely!
    if (candidate > nowMs && nextDateISO === format(new Date(nowMs), 'yyyy-MM-dd')) {
      const prev = new Date(y, mo - 1, d - 1, h, m, s, 0);
      candidate = prev.getTime();
      effectiveDateISO = format(prev, 'yyyy-MM-dd');
      shifted = true;
    } else if (candidate > nowMs) {
      candidate = nowMs;
    }

    setDateISO(effectiveDateISO);
    setHour(h);
    setMinute(m);
    setSecond(s);
    setAutoShiftedYesterday(shifted);
    lastExternalMsRef.current = candidate;
    onChangeMs(candidate);
  };

  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const display12 = `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')} ${period}`;
  const elapsedPreviewMs = Math.max(0, Date.now() - valueMs);

  const pillLabel =
    dateISO === todayISO
      ? 'Today'
      : dateISO === yesterdayISO
        ? 'Yesterday'
        : format(new Date(`${dateISO}T00:00:00`), 'MMM d, yyyy');

  return (
    <div
      className="rounded-[26px] bg-gradient-to-b from-[#F8FAFC] to-[#FFFFFF] border border-neutral-200/80 p-3.5 shadow-card overflow-hidden space-y-2.5"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      data-lenis-prevent
    >
      {/* Quick Date Row */}
      <div className="flex items-center justify-between gap-2">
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
                  commit(btn.iso, hour, minute, second);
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
                commit(e.target.value, hour, minute, second);
              }
            }}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>
      </div>

      {/* Selected Time Readout Pill */}
      <div className="text-center pt-0.5 pb-1">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0A84FF] text-white text-[11.5px] font-bold shadow-[0_6px_14px_rgba(10,132,255,0.28)]">
          <span>{pillLabel}</span>
          <span className="opacity-65">•</span>
          <span className="tabular-nums tracking-wide">{display12}</span>
        </div>
      </div>

      {/* 3 Completely Independent Rulers: HOUR, MIN, SEC */}
      <div className="space-y-2">
        <SingleHorizontalRuler
          label="Hour"
          count={24}
          value={hour}
          accent="#0A84FF"
          spacingPx={34}
          majorEvery={3}
          onChange={(h) => commit(dateISO, h, minute, second)}
        />
        <SingleHorizontalRuler
          label="Min"
          count={60}
          value={minute}
          accent="#0EA5E9"
          spacingPx={30}
          majorEvery={5}
          onChange={(m) => commit(dateISO, hour, m, second)}
        />
        <SingleHorizontalRuler
          label="Sec"
          count={60}
          value={second}
          accent="#10B981"
          spacingPx={30}
          majorEvery={10}
          onChange={(s) => commit(dateISO, hour, minute, s)}
        />
      </div>

      {/* Footer Live Preview + Reset Now */}
      <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-neutral-500 tabular-nums truncate">
            {autoShiftedYesterday
              ? `Auto-set Yesterday • Running ${formatTotalHoursTimer(elapsedPreviewMs)}`
              : `Timer starts at ${formatTotalHoursTimer(elapsedPreviewMs)}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            hapticTap();
            const n = new Date();
            commit(
              format(n, 'yyyy-MM-dd'),
              n.getHours(),
              n.getMinutes(),
              n.getSeconds()
            );
          }}
          className="h-7 px-3 rounded-full bg-[#0A84FF]/10 text-[#0A84FF] text-[11px] font-extrabold active:scale-95 transition shrink-0"
        >
          Reset Now
        </button>
      </div>
    </div>
  );
};
