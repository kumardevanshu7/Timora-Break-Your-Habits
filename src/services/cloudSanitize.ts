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

export function safeOptionalPositiveInt(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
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
  const updatedAtMs = safeNonNegativeInt(d.updatedAtMs);
  const archivedAtMs = safeOptionalPositiveInt(d.archivedAtMs);
  const deletedAtMs = safeOptionalPositiveInt(d.deletedAtMs);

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
    archivedAtMs,
    updatedAtMs,
    deletedAtMs,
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

export interface MergeHabitsResult {
  merged: Habit[];
  upsertsToPush: Habit[];
  tombstonesToPush: Habit[];
}

function getHabitRevision(h: Habit): number {
  return typeof h.updatedAtMs === 'number' && Number.isFinite(h.updatedAtMs) && h.updatedAtMs > 0
    ? Math.floor(h.updatedAtMs)
    : 0;
}

/**
 * Conflict-safe last-write-wins merge keyed on `updatedAtMs` + `deletedAtMs` tombstones.
 * NEVER uses max(days) or min(startedAtMs), so a recent Fall/reset or delete
 * is never overwritten by a stale cloud or local snapshot!
 */
export function mergeHabitsWithTombstones(
  local: Habit[],
  remote: Habit[],
  remoteDeletedAtMs: Record<string, number> = {},
  localDeletes: Record<string, { deletedAtMs: number; habit: Habit }> = {},
  clearedAllAtMs = 0
): MergeHabitsResult {
  const remoteById = new Map<string, Habit>();
  for (const r of remote) {
    if (!r.id.startsWith('seed-')) remoteById.set(r.id, r);
  }

  const localById = new Map<string, Habit>();
  for (const l of local) {
    if (l.id.startsWith('seed-')) continue;
    const prev = localById.get(l.id);
    if (!prev || getHabitRevision(l) >= getHabitRevision(prev)) {
      localById.set(l.id, l);
    }
  }

  const allIds = new Set<string>([
    ...remoteById.keys(),
    ...localById.keys(),
    ...Object.keys(localDeletes),
  ]);

  const merged: Habit[] = [];
  const upsertsToPush: Habit[] = [];
  const tombstonesToPush: Habit[] = [];

  for (const id of allIds) {
    const r = remoteById.get(id);
    const l = localById.get(id);
    const localDel = localDeletes[id];
    const tombstoneMs = Math.max(
      remoteDeletedAtMs[id] ?? 0,
      localDel?.deletedAtMs ?? 0,
      clearedAllAtMs
    );

    const rTs = r ? getHabitRevision(r) : -1;
    const lTs = l ? getHabitRevision(l) : -1;

    // Pick newest active record (strictly newer local wins; exact tie keeps remote)
    let winner: Habit | null = null;
    let winnerFromLocal = false;
    if (r && l) {
      if (lTs > rTs) {
        winner = l;
        winnerFromLocal = true;
      } else {
        winner = r;
        winnerFromLocal = false;
      }
    } else if (l) {
      winner = l;
      winnerFromLocal = true;
    } else if (r) {
      winner = r;
      winnerFromLocal = false;
    }

    const winnerTs = winner ? getHabitRevision(winner) : -1;

    // Check if tombstone / clearAll suppresses the active winner
    if (tombstoneMs > 0 && winnerTs <= tombstoneMs) {
      const remoteDelMs = remoteDeletedAtMs[id] ?? 0;
      // Push tombstone only if Firestore does not already have a tombstone >= tombstoneMs
      if (tombstoneMs > remoteDelMs && ((r && (localDel || clearedAllAtMs >= rTs)) || localDel)) {
        const seed = localDel?.habit ?? r;
        if (seed) {
          tombstonesToPush.push({
            ...seed,
            updatedAtMs: tombstoneMs,
            deletedAtMs: tombstoneMs,
          });
        }
      }
      continue;
    }

    if (winner) {
      merged.push(winner);
      if (winnerFromLocal) {
        upsertsToPush.push({
          ...winner,
          updatedAtMs: winnerTs > 0 ? winnerTs : Date.now(),
          deletedAtMs: null,
        });
      }
    }
  }

  return { merged, upsertsToPush, tombstonesToPush };
}

/**
 * Convenience wrapper for merging local + cloud habits by `updatedAtMs`.
 * Keeps newer revision cleanly (Fall / edit wins) and preserves unique guest habits.
 */
export function mergeLocalAndCloudHabits(local: Habit[], remote: Habit[]): Habit[] {
  return mergeHabitsWithTombstones(local, remote).merged;
}
