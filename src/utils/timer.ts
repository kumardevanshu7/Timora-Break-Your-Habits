import type { Habit } from '../types';

export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Computes exact elapsed clean time in milliseconds for a habit.
 * Archived habits freeze at their saved `days * 24h`.
 */
export function getHabitElapsedMs(
  habit: Pick<Habit, 'startedAtMs' | 'days' | 'archived'>,
  nowMs = Date.now()
): number {
  if (habit.archived) {
    return Math.max(0, habit.days) * MS_PER_DAY;
  }
  const start =
    typeof habit.startedAtMs === 'number' && Number.isFinite(habit.startedAtMs) && habit.startedAtMs > 0
      ? habit.startedAtMs
      : nowMs - Math.max(0, habit.days) * MS_PER_DAY;
  return Math.max(0, nowMs - start);
}

/** Every full 24 hours automatically earns +1 clean day. */
export function getCompletedDaysFromElapsed(elapsedMs: number): number {
  return Math.max(0, Math.floor(elapsedMs / MS_PER_DAY));
}

/** Fractional days (e.g. 1.5d at 36h) for smooth live progress bars. */
export function getFractionalDaysFromElapsed(elapsedMs: number): number {
  return Math.max(0, elapsedMs / MS_PER_DAY);
}

/** Progress within the current 24-hour day (0..1). */
export function getCurrentDayProgress(elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.min(1, (elapsedMs % MS_PER_DAY) / MS_PER_DAY);
}

/** Remaining time until the next 24-hour day completes. */
export function getRemainingToNextDayMs(elapsedMs: number): number {
  const rem = elapsedMs % MS_PER_DAY;
  return rem === 0 ? MS_PER_DAY : MS_PER_DAY - rem;
}

const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');

/**
 * Total elapsed hours formatted cleanly as `HH:MM:SS` (e.g. `34:34:56`, `48:02:34`).
 */
export function formatTotalHoursTimer(elapsedMs: number): string {
  const safe = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
}

/** Simple long-press label (e.g. `48:02:34` -> `2 days+`). */
export function formatHoldDaysLabel(elapsedMs: number): string {
  const days = getCompletedDaysFromElapsed(elapsedMs);
  return `${days} ${days === 1 ? 'day' : 'days'}+`;
}

/** Crisp tabular-nums live timer string shown on habit cards & hero timer. */
export function formatLiveTimer(elapsedMs: number): string {
  return formatTotalHoursTimer(elapsedMs);
}

/** Compact duration label used inside Fall logs & countdown hints. */
export function formatShortDuration(elapsedMs: number): string {
  const safe = Math.max(0, Math.floor(elapsedMs / 1000));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${safe}s`;
}

/**
 * Computes transparent, fair XP penalty when a user logs a Fall/Relapse.
 * - Base penalty: 20 XP
 * - Plus 5 XP per streak day broken (capped at 120 XP max so recovery stays motivating!)
 */
export function computeFallXpPenalty(streakDaysBefore: number): number {
  const safeDays = Math.max(0, Math.floor(streakDaysBefore));
  return Math.min(120, 20 + safeDays * 5);
}

/** Builds YYYY-MM-DD dates covered from `startedAtMs` through `nowMs` (for Calendar & Fire Strip). */
export function buildCleanDateList(startedAtMs: number, nowMs: number, maxDays = 400): string[] {
  const completed = getCompletedDaysFromElapsed(Math.max(0, nowMs - startedAtMs));
  const count = Math.min(completed, maxDays);
  const dates: string[] = [];
  const base = new Date(nowMs);
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const y = d.getFullYear();
    const m = pad2(d.getMonth() + 1);
    const day = pad2(d.getDate());
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}
