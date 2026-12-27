import { format } from 'date-fns';
import { XP_PER_CLEAN_DAY } from '../config/overallLevels';
import type { Habit } from '../types';
import { isNoFapHabit } from './nofapDetector';
import { MS_PER_DAY } from './timer';

export const WEEKLY_RECAP_STORAGE_KEY = 'timora-weekly-recap-v1';

export type WeeklyDayStatus = 'clean' | 'slip' | 'none';

export interface WeeklyRecapDay {
  /** Local ISO date YYYY-MM-DD */
  dateISO: string;
  /** Short weekday label: M, T, W, T, F, S, S */
  shortLabel: string;
  status: WeeklyDayStatus;
}

export interface WeeklyRecapBestHabit {
  id: string;
  title: string;
  cleanDays: number;
  streakMs: number;
  /** True when matched by `isNoFapHabit` — NEVER revealed on shared images */
  isPrivate: boolean;
}

export interface WeeklyRecapData {
  weekStartISO: string;
  weekEndISO: string;
  dateRangeLabel: string;
  perDay: WeeklyRecapDay[];
  cleanDays: number;
  slips: number;
  bestHabit: WeeklyRecapBestHabit | null;
  xpFromDays: number;
  changeVsLastWeek: number;
  prevWeekTracked: boolean;
  trackedHabitsCount: number;
  hasActivity: boolean;
  message: string;
  mascotVariant: 'cheer' | 'comfort';
}

const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

export function toLocalDateISO(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Local midnight of the Monday containing `refDate` (Mon–Sun week). */
export function getMondayOfWeek(refDate: Date): Date {
  const offsetFromMon = (refDate.getDay() + 6) % 7;
  return new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() - offsetFromMon,
    0,
    0,
    0,
    0
  );
}

/** Local midnight of the most recently completed Monday–Sunday week's Monday. */
export function getPreviousCompleteWeekStart(now: Date | number = new Date()): Date {
  const ref = now instanceof Date ? now : new Date(now);
  const thisMon = getMondayOfWeek(ref);
  return new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 7, 0, 0, 0, 0);
}

/** Auto-open runs on Monday–Saturday (never on Sunday, when the current week isn't finished). */
export function isWeeklyRecapAutoOpenDay(now: Date | number = new Date()): boolean {
  const ref = now instanceof Date ? now : new Date(now);
  return ref.getDay() !== 0;
}

function formatWeekRangeLabel(weekStart: Date): string {
  const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
  const sameYear = weekStart.getFullYear() === weekEnd.getFullYear();
  const sameMonth = sameYear && weekStart.getMonth() === weekEnd.getMonth();
  if (sameMonth) {
    return `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'd, yyyy')}`;
  }
  if (sameYear) {
    return `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`;
  }
  return `${format(weekStart, 'MMM d, yyyy')} – ${format(weekEnd, 'MMM d, yyyy')}`;
}

interface StreakInterval {
  startMs: number;
  endMs: number;
}

function computeSingleWeekMetrics(habits: Habit[], weekStart: Date, nowMs: number) {
  const startMidnight = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate(),
    0,
    0,
    0,
    0
  );

  const dayBounds = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(
      startMidnight.getFullYear(),
      startMidnight.getMonth(),
      startMidnight.getDate() + i,
      0,
      0,
      0,
      0
    );
    const end = new Date(
      startMidnight.getFullYear(),
      startMidnight.getMonth(),
      startMidnight.getDate() + i + 1,
      0,
      0,
      0,
      0
    );
    return {
      startMs: start.getTime(),
      endMs: end.getTime(),
      dateISO: toLocalDateISO(start.getTime()),
      shortLabel: WEEKDAY_INITIALS[i],
    };
  });

  const dayHasClean = Array<boolean>(7).fill(false);
  const dayHasSlip = Array<boolean>(7).fill(false);
  let cleanDays = 0;
  let slips = 0;
  let trackedHabitsCount = 0;
  let bestHabit: WeeklyRecapBestHabit | null = null;

  for (const habit of habits) {
    const intervals: StreakInterval[] = [];
    const fallLogs = Array.isArray(habit.fallLogs) ? habit.fallLogs : [];

    // Current streak (frozen at archivedAtMs for archived habits)
    const rawEndMs =
      habit.archived &&
      typeof habit.archivedAtMs === 'number' &&
      Number.isFinite(habit.archivedAtMs) &&
      habit.archivedAtMs > 0
        ? Math.min(habit.archivedAtMs, nowMs)
        : nowMs;
    const rawStartMs =
      typeof habit.startedAtMs === 'number' &&
      Number.isFinite(habit.startedAtMs) &&
      habit.startedAtMs > 0
        ? habit.startedAtMs
        : rawEndMs;

    const currentStreakMs = Math.max(0, rawEndMs - rawStartMs);
    if (rawStartMs > 0 && rawEndMs >= rawStartMs) {
      intervals.push({ startMs: rawStartMs, endMs: rawEndMs });
    }

    // Past streaks reconstructed from fall logs
    const habitSlipDayIndexes = new Set<number>();
    for (const log of fallLogs) {
      const atMs = Number(log?.atMs);
      if (!Number.isFinite(atMs) || atMs <= 0) continue;
      const dur =
        typeof log.streakDurationMs === 'number' &&
        Number.isFinite(log.streakDurationMs) &&
        log.streakDurationMs > 0
          ? log.streakDurationMs
          : 0;
      if (dur > 0) {
        intervals.push({ startMs: atMs - dur, endMs: atMs });
      }
      // Count every slip that landed inside this Mon–Sun week (even multiple on same day)
      for (let i = 0; i < 7; i++) {
        if (atMs >= dayBounds[i].startMs && atMs < dayBounds[i].endMs) {
          slips += 1;
          habitSlipDayIndexes.add(i);
          dayHasSlip[i] = true;
          break;
        }
      }
    }

    let habitCleanDays = 0;
    for (let i = 0; i < 7; i++) {
      if (habitSlipDayIndexes.has(i)) continue;
      const b = dayBounds[i];
      const covered = intervals.some((iv) => iv.startMs < b.endMs && iv.endMs > b.startMs);
      if (covered) {
        habitCleanDays += 1;
        cleanDays += 1;
        dayHasClean[i] = true;
      }
    }

    if (habitCleanDays > 0 || habitSlipDayIndexes.size > 0) {
      trackedHabitsCount += 1;
    }

    if (habitCleanDays > 0) {
      const rankStreakMs =
        currentStreakMs > 0 ? currentStreakMs : Math.max(0, habit.days) * MS_PER_DAY;
      const candidate: WeeklyRecapBestHabit = {
        id: habit.id,
        title: habit.title || 'Habit',
        cleanDays: habitCleanDays,
        streakMs: rankStreakMs,
        isPrivate: isNoFapHabit(habit),
      };
      if (
        !bestHabit ||
        candidate.cleanDays > bestHabit.cleanDays ||
        (candidate.cleanDays === bestHabit.cleanDays && candidate.streakMs > bestHabit.streakMs)
      ) {
        bestHabit = candidate;
      }
    }
  }

  const perDay: WeeklyRecapDay[] = dayBounds.map((b, i) => ({
    dateISO: b.dateISO,
    shortLabel: b.shortLabel,
    // Multi-habit priority: slip > clean > none
    status: dayHasSlip[i] ? 'slip' : dayHasClean[i] ? 'clean' : 'none',
  }));

  return {
    perDay,
    cleanDays,
    slips,
    bestHabit,
    trackedHabitsCount,
    hasActivity: cleanDays > 0 || slips > 0,
    weekStartISO: dayBounds[0].dateISO,
    weekEndISO: dayBounds[6].dateISO,
  };
}

export function buildWeeklyRecapMessage(params: {
  cleanDays: number;
  slips: number;
  changeVsLastWeek: number;
  prevWeekTracked: boolean;
}): string {
  if (params.slips === 0) {
    return 'A fully clean week. Brilliant!';
  }
  if (params.prevWeekTracked && params.changeVsLastWeek > 0) {
    const n = params.changeVsLastWeek;
    return `${n} more clean ${n === 1 ? 'day' : 'days'} than last week.`;
  }
  const c = params.cleanDays;
  if (c === 1) {
    return 'That 1 clean day is still yours. New week, fresh start.';
  }
  return `Those ${c} clean days are still yours. New week, fresh start.`;
}

/**
 * Pure weekly recap builder (Mon–Sun local time).
 * Never uses the mutable `habit.days` field for weekly totals so Fall resets cannot skew history.
 */
export function buildWeeklyRecap(
  habits: Habit[],
  weekStart: Date | number,
  now: Date | number = new Date()
): WeeklyRecapData {
  const wsDate = weekStart instanceof Date ? weekStart : new Date(weekStart);
  const startMon = getMondayOfWeek(wsDate);
  const nowMs = now instanceof Date ? now.getTime() : now;

  const current = computeSingleWeekMetrics(habits, startMon, nowMs);
  const prevStart = new Date(
    startMon.getFullYear(),
    startMon.getMonth(),
    startMon.getDate() - 7,
    0,
    0,
    0,
    0
  );
  const previous = computeSingleWeekMetrics(habits, prevStart, nowMs);
  const changeVsLastWeek = current.cleanDays - previous.cleanDays;
  const message = buildWeeklyRecapMessage({
    cleanDays: current.cleanDays,
    slips: current.slips,
    changeVsLastWeek,
    prevWeekTracked: previous.hasActivity,
  });

  return {
    weekStartISO: current.weekStartISO,
    weekEndISO: current.weekEndISO,
    dateRangeLabel: formatWeekRangeLabel(startMon),
    perDay: current.perDay,
    cleanDays: current.cleanDays,
    slips: current.slips,
    bestHabit: current.bestHabit,
    xpFromDays: current.cleanDays * XP_PER_CLEAN_DAY,
    changeVsLastWeek,
    prevWeekTracked: previous.hasActivity,
    trackedHabitsCount: current.trackedHabitsCount,
    hasActivity: current.hasActivity,
    message,
    mascotVariant: current.slips === 0 ? 'cheer' : 'comfort',
  };
}

function readShownMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(WEEKLY_RECAP_STORAGE_KEY);
    if (!raw) return {};
    // Support legacy bare date string gracefully
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return { guest: raw };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getLastShownRecapWeek(scopeKey = 'guest'): string | null {
  const map = readShownMap();
  return map[scopeKey || 'guest'] ?? null;
}

export function markRecapWeekShown(weekStartISO: string, scopeKey = 'guest'): boolean {
  try {
    const map = readShownMap();
    map[scopeKey || 'guest'] = weekStartISO;
    localStorage.setItem(WEEKLY_RECAP_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function shouldAutoOpenWeeklyRecap(
  habits: Habit[],
  now: Date | number = new Date(),
  scopeKey = 'guest'
): WeeklyRecapData | null {
  if (!isWeeklyRecapAutoOpenDay(now)) return null;
  const weekStart = getPreviousCompleteWeekStart(now);
  const weekStartISO = toLocalDateISO(weekStart.getTime());
  if (getLastShownRecapWeek(scopeKey) === weekStartISO) return null;
  const recap = buildWeeklyRecap(habits, weekStart, now);
  return recap.hasActivity ? recap : null;
}
