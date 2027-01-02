import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { Calendar, RotateCcw } from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import { formatTotalHoursTimer } from '../utils/timer';

const ITEM_HEIGHT = 40;
const WHEEL_HEIGHT = ITEM_HEIGHT * 5; // 200px total — 2 above, 1 selected, 2 below
const SPACER_PX = ITEM_HEIGHT * 2; // 80px top/bottom padding so index 0 & last center cleanly

interface WheelColumnProps {
  ariaLabel: string;
  items: string[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  widthClass?: string;
  /** Infinite cyclic wrap-around drum (e.g. 59 -> 00 and 00 -> 59) */
  loop?: boolean;
}

const LOOP_COPIES = 5;
const LOOP_CENTER_COPY = 2;

/**
 * Silky-smooth native GPU scroll-snap drum wheel with optional seamless cyclic looping.
 * Avoids per-frame React re-renders so Android WebView scrolling stays locked at 60–120fps.
 */
export const WheelColumn: React.FC<WheelColumnProps> = ({
  ariaLabel,
  items,
  selectedIndex,
  onSelectIndex,
  widthClass = 'flex-1',
  loop = false,
}) => {
  const N = Math.max(1, items.length);
  const safeSelected = ((selectedIndex % N) + N) % N;
  const renderedItems = useMemo(() => {
    if (!loop) return items;
    const out: string[] = [];
    for (let c = 0; c < LOOP_COPIES; c++) {
      for (let i = 0; i < N; i++) {
        out.push(items[i]);
      }
    }
    return out;
  }, [items, loop, N]);

  const toCenterRawIdx = (logicalIdx: number) =>
    loop ? LOOP_CENTER_COPY * N + (((logicalIdx % N) + N) % N) : Math.max(0, Math.min(N - 1, logicalIdx));

  const toLogicalIdx = (rawIdx: number) =>
    loop ? ((rawIdx % N) + N) % N : Math.max(0, Math.min(N - 1, rawIdx));

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const programmaticRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const lastHapticRawIdxRef = useRef(toCenterRawIdx(safeSelected));
  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;
  const [visualRawIndex, setVisualRawIndex] = useState(() => toCenterRawIdx(safeSelected));

  const silentJumpToRaw = (rawIdx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    programmaticRef.current = true;
    el.scrollTo({ top: rawIdx * ITEM_HEIGHT, behavior: 'auto' });
    setVisualRawIndex(rawIdx);
    lastHapticRawIdxRef.current = rawIdx;
    if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    programmaticTimerRef.current = window.setTimeout(() => {
      programmaticRef.current = false;
    }, 90);
  };

  // Sync scroll position on mount & when selectedIndex updates externally (e.g. "Reset Now", preset tap, edit open)
  useEffect(() => {
    const el = scrollerRef.current;
    const centerRaw = toCenterRawIdx(safeSelected);
    if (!el) {
      setVisualRawIndex(centerRaw);
      lastHapticRawIdxRef.current = centerRaw;
      return;
    }
    const currentRaw = Math.max(0, Math.min(renderedItems.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
    const currentLogical = toLogicalIdx(currentRaw);
    // Avoid jumping an active loop copy if logical selection already matches
    if (currentLogical !== safeSelected || Math.abs(el.scrollTop - currentRaw * ITEM_HEIGHT) > 2 && !loop) {
      silentJumpToRaw(centerRaw);
    } else if (loop && (currentRaw < N || currentRaw >= (LOOP_COPIES - 1) * N)) {
      silentJumpToRaw(centerRaw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeSelected, loop, N]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    };
  }, []);

  const recenterIfNeeded = (rawIdx: number) => {
    if (!loop) return;
    if (rawIdx < N || rawIdx >= (LOOP_COPIES - 1) * N) {
      const centerRaw = toCenterRawIdx(toLogicalIdx(rawIdx));
      silentJumpToRaw(centerRaw);
    }
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const rawIdx = Math.max(
      0,
      Math.min(renderedItems.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
    );

    if (rawIdx !== lastHapticRawIdxRef.current) {
      lastHapticRawIdxRef.current = rawIdx;
      setVisualRawIndex(rawIdx);
      if (!programmaticRef.current) {
        hapticTap();
      }
    }

    if (programmaticRef.current) return;

    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      const finalRaw = Math.max(
        0,
        Math.min(renderedItems.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
      );
      const finalLogical = toLogicalIdx(finalRaw);
      setVisualRawIndex(finalRaw);
      onSelectIndexRef.current(finalLogical);
      recenterIfNeeded(finalRaw);
    }, 110);
  };

  const handleTapItem = (rawIdx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const logical = toLogicalIdx(rawIdx);
    hapticTap();
    programmaticRef.current = true;
    setVisualRawIndex(rawIdx);
    lastHapticRawIdxRef.current = rawIdx;
    el.scrollTo({ top: rawIdx * ITEM_HEIGHT, behavior: 'smooth' });
    onSelectIndex(logical);
    if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    programmaticTimerRef.current = window.setTimeout(() => {
      programmaticRef.current = false;
      recenterIfNeeded(rawIdx);
    }, 280);
  };

  return (
    <div className={`relative min-w-0 ${widthClass}`} style={{ height: WHEEL_HEIGHT }}>
      <div
        ref={scrollerRef}
        role="listbox"
        aria-label={ariaLabel}
        onScroll={handleScroll}
        className="h-full overflow-y-auto no-scrollbar snap-y snap-mandatory overscroll-contain"
        style={{
          WebkitOverflowScrolling: 'touch',
          paddingTop: SPACER_PX,
          paddingBottom: SPACER_PX,
        }}
      >
        {renderedItems.map((label, rawIdx) => {
          const dist = Math.abs(rawIdx - visualRawIndex);
          const isSelected = dist === 0;
          return (
            <button
              key={`${ariaLabel}-${rawIdx}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleTapItem(rawIdx)}
              style={{ height: ITEM_HEIGHT }}
              className={`w-full snap-center flex items-center justify-center tabular-nums select-none transition-all duration-150 ${
                isSelected
                  ? 'text-[21px] font-bold text-[#171717] tracking-[-0.01em]'
                  : dist === 1
                    ? 'text-[16px] font-medium text-neutral-400'
                    : 'text-[14px] font-normal text-neutral-300'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface ModernWheelClockProps {
  /** Hour in 24h format (0–23) */
  hour24: number;
  minute: number;
  second?: number;
  showSeconds?: boolean;
  onChange: (next: { hour24: number; minute: number; second: number }) => void;
}

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const PERIODS = ['AM', 'PM'];

export const ModernWheelClock: React.FC<ModernWheelClockProps> = ({
  hour24,
  minute,
  second = 0,
  showSeconds = false,
  onChange,
}) => {
  const isPm = hour24 >= 12;
  const h12Index = (hour24 % 12 === 0 ? 12 : hour24 % 12) - 1; // 0..11
  const latestRef = useRef({ hour24, minute, second, isPm, h12Index, onChange });
  latestRef.current = { hour24, minute, second, isPm, h12Index, onChange };

  const toHour24 = (nextH12Idx: number, nextIsPm: boolean) => {
    const h12 = nextH12Idx + 1; // 1..12
    if (nextIsPm) return h12 === 12 ? 12 : h12 + 12;
    return h12 === 12 ? 0 : h12;
  };

  return (
    <div
      className="relative rounded-[22px] bg-white border border-neutral-200/80 overflow-hidden px-3"
      style={{ height: WHEEL_HEIGHT }}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      data-lenis-prevent
    >
      {/* Clean single centered selection pill band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-2xl bg-[#F4F3EF] border border-neutral-200/75"
        style={{ height: ITEM_HEIGHT }}
      />

      {/* Soft white top/bottom fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[72px] bg-gradient-to-b from-white via-white/85 to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-white via-white/85 to-transparent z-10"
      />

      <div className="relative z-[5] flex items-center justify-center h-full gap-0.5">
        <WheelColumn
          ariaLabel="Hour"
          items={HOURS_12}
          selectedIndex={h12Index}
          loop
          onSelectIndex={(idx) => {
            const cur = latestRef.current;
            cur.onChange({ hour24: toHour24(idx, cur.isPm), minute: cur.minute, second: cur.second });
          }}
          widthClass="w-[62px]"
        />
        <span className="text-[19px] font-bold text-neutral-300 pb-0.5 select-none">:</span>
        <WheelColumn
          ariaLabel="Minute"
          items={MINUTES_60}
          selectedIndex={minute}
          loop
          onSelectIndex={(idx) => {
            const cur = latestRef.current;
            cur.onChange({ hour24: cur.hour24, minute: idx, second: cur.second });
          }}
          widthClass="w-[62px]"
        />
        {showSeconds && (
          <>
            <span className="text-[19px] font-bold text-neutral-300 pb-0.5 select-none">:</span>
            <WheelColumn
              ariaLabel="Second"
              items={MINUTES_60}
              selectedIndex={second}
              loop
              onSelectIndex={(idx) => {
                const cur = latestRef.current;
                cur.onChange({ hour24: cur.hour24, minute: cur.minute, second: idx });
              }}
              widthClass="w-[62px]"
            />
          </>
        )}
        <div className="w-2 shrink-0" />
        <WheelColumn
          ariaLabel="AM or PM"
          items={PERIODS}
          selectedIndex={isPm ? 1 : 0}
          onSelectIndex={(idx) => {
            const cur = latestRef.current;
            cur.onChange({
              hour24: toHour24(cur.h12Index, idx === 1),
              minute: cur.minute,
              second: cur.second,
            });
          }}
          widthClass="w-[58px]"
        />
      </div>
    </div>
  );
};

interface ModernTimePickerProps {
  valueMs: number;
  onChangeMs: (nextMs: number) => void;
}

/**
 * Minimal modern start-time picker for AddHabitSheet:
 * - Segmented date pills (Today / Yesterday / Date)
 * - Smooth vertical GPU scroll-snap drum wheel (HH : MM : SS AM/PM)
 * - Subtle live elapsed readout + Reset Now action
 */
export const ModernTimePicker: React.FC<ModernTimePickerProps> = ({
  valueMs,
  onChangeMs,
}) => {
  const safeValueMs = Number.isFinite(valueMs) ? valueMs : Date.now();
  const [dateISO, setDateISO] = useState(() => format(new Date(safeValueMs), 'yyyy-MM-dd'));
  const [hour, setHour] = useState(() => new Date(safeValueMs).getHours());
  const [minute, setMinute] = useState(() => new Date(safeValueMs).getMinutes());
  const [second, setSecond] = useState(() => new Date(safeValueMs).getSeconds());
  const [autoShiftedYesterday, setAutoShiftedYesterday] = useState(false);

  const lastExternalMsRef = useRef(safeValueMs);
  const dateIsoRef = useRef(dateISO);
  dateIsoRef.current = dateISO;

  useEffect(() => {
    const safeNext = Number.isFinite(valueMs) ? valueMs : Date.now();
    if (Math.abs(safeNext - lastExternalMsRef.current) > 2000) {
      const d = new Date(safeNext);
      setDateISO(format(d, 'yyyy-MM-dd'));
      setHour(d.getHours());
      setMinute(d.getMinutes());
      setSecond(d.getSeconds());
      setAutoShiftedYesterday(false);
      lastExternalMsRef.current = safeNext;
    }
  }, [valueMs]);

  const MAX_BACKDATE_DAYS = 3650;
  const nowDate = new Date();
  const todayISO = format(nowDate, 'yyyy-MM-dd');
  const yesterdayISO = format(addDays(nowDate, -1), 'yyyy-MM-dd');
  const minDateISO = format(addDays(nowDate, -MAX_BACKDATE_DAYS), 'yyyy-MM-dd');

  const safeFormatDay = (iso: string) => {
    const parsed = new Date(`${iso}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? 'Date' : format(parsed, 'MMM d');
  };

  const commit = (nextDateISO: string, h: number, m: number, s: number) => {
    const parts = nextDateISO.split('-').map(Number);
    const [y, mo, d] = parts;
    const nowMs = Date.now();
    const minMs = nowMs - MAX_BACKDATE_DAYS * 86_400_000;
    if (
      parts.length !== 3 ||
      !Number.isFinite(y) ||
      !Number.isFinite(mo) ||
      !Number.isFinite(d)
    ) {
      return;
    }
    let effectiveDateISO = nextDateISO;
    let candidate = new Date(y, mo - 1, d, h, m, s, 0).getTime();
    if (!Number.isFinite(candidate)) return;
    let shifted = false;

    if (candidate > nowMs && nextDateISO === format(new Date(nowMs), 'yyyy-MM-dd')) {
      const prev = new Date(y, mo - 1, d - 1, h, m, s, 0);
      candidate = prev.getTime();
      effectiveDateISO = format(prev, 'yyyy-MM-dd');
      shifted = true;
    } else if (candidate > nowMs) {
      candidate = nowMs;
    }
    if (candidate < minMs) {
      candidate = minMs;
      effectiveDateISO = format(new Date(candidate), 'yyyy-MM-dd');
    }

    dateIsoRef.current = effectiveDateISO;
    setDateISO(effectiveDateISO);
    setHour(h);
    setMinute(m);
    setSecond(s);
    setAutoShiftedYesterday(shifted);
    lastExternalMsRef.current = candidate;
    onChangeMs(candidate);
  };

  const displayLabel = useMemo(() => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const dayStr =
      dateISO === todayISO
        ? 'Today'
        : dateISO === yesterdayISO
          ? 'Yesterday'
          : safeFormatDay(dateISO);
    return `${dayStr} · ${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')} ${period}`;
  }, [dateISO, hour, minute, second, todayISO, yesterdayISO]);

  const elapsedPreviewMs = Math.max(0, Date.now() - safeValueMs);

  return (
    <div className="rounded-[24px] bg-white border border-neutral-200/80 p-3 shadow-card space-y-2.5">
      {/* Top row: minimal segmented date control + Date button */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center p-0.5 rounded-full bg-[#F4F3EF] border border-neutral-200/60">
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
                className={`h-8 px-3 rounded-full text-[11.5px] font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'text-neutral-600'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <label className="relative h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-[#F4F3EF] border border-neutral-200/60 text-[11.5px] font-bold text-[#171717] cursor-pointer active:scale-95 transition">
          <Calendar className="w-3.5 h-3.5 text-neutral-600" />
          <span>
            {dateISO !== todayISO && dateISO !== yesterdayISO
              ? safeFormatDay(dateISO)
              : 'Date'}
          </span>
          <input
            type="date"
            aria-label="Pick start date"
            min={minDateISO}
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

      {/* Smooth Minimal Vertical Drum Wheel */}
      <ModernWheelClock
        hour24={hour}
        minute={minute}
        second={second}
        showSeconds
        onChange={({ hour24, minute: m, second: s }) =>
          commit(dateIsoRef.current, hour24, m, s)
        }
      />

      {/* Crisp minimal readout + Reset Now */}
      <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
        <div className="min-w-0">
          <p className="text-[11.5px] font-bold text-[#171717] tabular-nums truncate">
            {displayLabel}
          </p>
          <p className="text-[10.5px] font-medium text-neutral-500 tabular-nums truncate">
            {autoShiftedYesterday
              ? `Adjusted to Yesterday · Elapsed ${formatTotalHoursTimer(elapsedPreviewMs)}`
              : `Elapsed ${formatTotalHoursTimer(elapsedPreviewMs)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            const n = new Date();
            commit(format(n, 'yyyy-MM-dd'), n.getHours(), n.getMinutes(), n.getSeconds());
          }}
          className="h-8 px-3 rounded-full bg-[#F4F3EF] border border-neutral-200/70 text-[#171717] text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          Now
        </button>
      </div>
    </div>
  );
};
