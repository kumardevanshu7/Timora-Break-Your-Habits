import { getPastelColor } from '../config/colors';
import { HABIT_ICONS } from '../config/icons';
import { MIN_USER_AGE } from '../config/legal';
import type { UserProfile } from '../store/useTimoraStore';
import type { FallLogEntry, Habit, HabitIconId } from '../types';
import { MS_PER_DAY } from '../utils/timer';

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const VALID_ICON_IDS = new Set<string>(HABIT_ICONS.map((i) => i.id));

export function safeNonNegativeInt(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export function sanitizeFallLogs(raw: unknown): FallLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: FallLogEntry[] = [];
  for (const item of raw.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    const atMs = safeNonNegativeInt(f.atMs);
    if (atMs <= 0) continue;
    const dateISO = ISO_DATE_RE.test(String(f.dateISO ?? ''))
      ? String(f.dateISO)
      : new Date(atMs).toISOString().slice(0, 10);
    out.push({
      id: String(f.id ?? `fall-${atMs}`).slice(0, 64),
      atMs,
      dateISO,
      streakDaysBefore: safeNonNegativeInt(f.streakDaysBefore),
      streakDurationMs: safeNonNegativeInt(f.streakDurationMs),
      reason: String(f.reason ?? 'Relapsed').trim().slice(0, 240) || 'Relapsed',
      xpPenalty: Math.min(500, safeNonNegativeInt(f.xpPenalty)),
    });
  }
  return out;
}

export function sanitizeHabitFromCloud(id: string, d: Record<string, unknown>): Habit {
  const rawIcon = String(d.icon ?? 'sparkles');
  const icon: HabitIconId = VALID_ICON_IDS.has(rawIcon)
    ? (rawIcon as HabitIconId)
    : 'sparkles';
  const color = getPastelColor(String(d.colorId ?? 'sky-breeze'));
  const rawDates = Array.isArray(d.checkedDates) ? d.checkedDates : [];
  const checkedDates = Array.from(
    new Set(rawDates.map(String).filter((s) => ISO_DATE_RE.test(s)))
  ).slice(0, 4000);
  const days = safeNonNegativeInt(d.days);
  const bestDays = Math.max(days, safeNonNegativeInt(d.bestDays));
  const rawStarted = Number(d.startedAtMs);
  const startedAtMs =
    Number.isFinite(rawStarted) && rawStarted > 0
      ? Math.floor(rawStarted)
      : Date.now() - days * MS_PER_DAY;
  const fallLogs = sanitizeFallLogs(d.fallLogs);
  const rawCreated = String(d.createdAt ?? '');
  const createdAt = ISO_DATE_RE.test(rawCreated)
    ? rawCreated
    : new Date().toISOString().slice(0, 10);

  return {
    id,
    title: String(d.title ?? 'Habit').trim().slice(0, 80) || 'Habit',
    note: String(d.note ?? '').slice(0, 200),
    icon,
    colorId: color.id,
    days,
    startedAtMs,
    fallLogs,
    slips: safeNonNegativeInt(d.slips),
    bestDays,
    createdAt,
    archived: Boolean(d.archived),
    checkedDates,
  };
}

export function sanitizeUserProfileFromCloud(raw: unknown): UserProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const name = typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '';
  const biggestHabit =
    typeof p.biggestHabit === 'string' ? p.biggestHabit.trim().slice(0, 60) : '';
  const gender = p.gender === 'girl' ? 'girl' : 'boy';
  let age: number | null = null;
  if (p.age !== null && p.age !== undefined && p.age !== '') {
    const n = Number(p.age);
    if (Number.isFinite(n) && n >= MIN_USER_AGE && n <= 99) {
      age = Math.floor(n);
    }
  }
  if (!name && !biggestHabit && age === null) return null;
  return {
    name: name || 'Champion',
    age,
    biggestHabit,
    gender,
  };
}

/**
 * Merges local guest habits with remote cloud habits by ID so signing into
 * an existing account never destroys habits created offline / as guest.
 */
export function mergeLocalAndCloudHabits(local: Habit[], remote: Habit[]): Habit[] {
  const byId = new Map<string, Habit>();
  for (const r of remote) {
    byId.set(r.id, r);
  }
  for (const l of local) {
    const existing = byId.get(l.id);
    if (!existing) {
      byId.set(l.id, l);
    } else {
      const mergedDates = Array.from(
        new Set([...existing.checkedDates, ...l.checkedDates])
      ).sort();
      const days = Math.max(existing.days, l.days);
      const mergedLogsMap = new Map<string, FallLogEntry>();
      for (const entry of [...(existing.fallLogs ?? []), ...(l.fallLogs ?? [])]) {
        mergedLogsMap.set(entry.id, entry);
      }
      const mergedLogs = Array.from(mergedLogsMap.values())
        .sort((a, b) => b.atMs - a.atMs)
        .slice(0, 100);
      const startedAtMs = Math.min(existing.startedAtMs || Date.now(), l.startedAtMs || Date.now());
      byId.set(l.id, {
        ...existing,
        days,
        startedAtMs,
        fallLogs: mergedLogs,
        bestDays: Math.max(existing.bestDays, l.bestDays, days),
        checkedDates: mergedDates,
      });
    }
  }
  return Array.from(byId.values());
}
