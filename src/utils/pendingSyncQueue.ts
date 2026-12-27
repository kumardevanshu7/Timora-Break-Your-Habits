import type { Habit } from '../types';

/**
 * Redacted delete marker — stores ONLY the deletion timestamp (never plaintext
 * titles, notes, or relapse journals) to protect user privacy in localStorage.
 */
export interface PendingDeleteEntry {
  deletedAtMs: number;
}

export interface PendingSyncQueue {
  upserts: Record<string, Habit>;
  deletes: Record<string, PendingDeleteEntry>;
  clearedAllAtMs: number;
  metaDirty: boolean;
  metaUpdatedAtMs?: number;
}

const EMPTY_QUEUE = (): PendingSyncQueue => ({
  upserts: {},
  deletes: {},
  clearedAllAtMs: 0,
  metaDirty: false,
  metaUpdatedAtMs: 0,
});

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function getPendingQueueKey(uid: string): string {
  return `timora-pending-${uid}`;
}

export function readPendingQueue(uid: string): PendingSyncQueue {
  try {
    const raw = localStorage.getItem(getPendingQueueKey(uid));
    if (!raw) return EMPTY_QUEUE();
    const parsed = JSON.parse(raw) as Partial<PendingSyncQueue>;
    return {
      upserts: isPlainObject(parsed.upserts) ? (parsed.upserts as Record<string, Habit>) : {},
      deletes: isPlainObject(parsed.deletes)
        ? (parsed.deletes as Record<string, PendingDeleteEntry>)
        : {},
      clearedAllAtMs:
        typeof parsed.clearedAllAtMs === 'number' && Number.isFinite(parsed.clearedAllAtMs)
          ? Math.max(0, Math.floor(parsed.clearedAllAtMs))
          : 0,
      metaDirty: Boolean(parsed.metaDirty),
      metaUpdatedAtMs:
        typeof parsed.metaUpdatedAtMs === 'number' && Number.isFinite(parsed.metaUpdatedAtMs)
          ? Math.max(0, Math.floor(parsed.metaUpdatedAtMs))
          : 0,
    };
  } catch {
    return EMPTY_QUEUE();
  }
}

export function writePendingQueue(uid: string, queue: PendingSyncQueue): boolean {
  try {
    localStorage.setItem(getPendingQueueKey(uid), JSON.stringify(queue));
    return true;
  } catch {
    return false;
  }
}

export function clearPendingQueue(uid: string): void {
  try {
    localStorage.removeItem(getPendingQueueKey(uid));
  } catch {
    // ignore
  }
}

export function hasPendingChanges(queue: PendingSyncQueue): boolean {
  return (
    Object.keys(queue.upserts).length > 0 ||
    Object.keys(queue.deletes).length > 0 ||
    queue.clearedAllAtMs > 0 ||
    queue.metaDirty
  );
}

export function enqueuePendingUpsert(uid: string, habit: Habit): boolean {
  const q = readPendingQueue(uid);
  const existingDel = q.deletes[habit.id];
  const minAfterDelete = existingDel ? existingDel.deletedAtMs + 1 : 0;
  const stamped: Habit = {
    ...habit,
    // Always stay strictly newer than any prior offline Clear All or delete on same ms.
    updatedAtMs: Math.max(Date.now(), habit.updatedAtMs ?? 0, q.clearedAllAtMs + 1, minAfterDelete),
    deletedAtMs: null,
  };
  q.upserts[habit.id] = stamped;
  if (existingDel && (stamped.updatedAtMs ?? 0) > existingDel.deletedAtMs) {
    delete q.deletes[habit.id];
  }
  return writePendingQueue(uid, q);
}

export function enqueuePendingDelete(
  uid: string,
  habitOrId: Pick<Habit, 'id'> | string,
  deletedAtMs = Date.now()
): boolean {
  const id = typeof habitOrId === 'string' ? habitOrId : habitOrId.id;
  const q = readPendingQueue(uid);
  delete q.upserts[id];
  q.deletes[id] = { deletedAtMs };
  return writePendingQueue(uid, q);
}

export function enqueuePendingClearAll(
  uid: string,
  victims: Array<Pick<Habit, 'id'> | string>,
  clearedAtMs = Date.now()
): boolean {
  const q = readPendingQueue(uid);
  q.upserts = {};
  q.clearedAllAtMs = Math.max(q.clearedAllAtMs, clearedAtMs);
  for (const v of victims) {
    const id = typeof v === 'string' ? v : v.id;
    q.deletes[id] = { deletedAtMs: clearedAtMs };
  }
  return writePendingQueue(uid, q);
}

export function enqueuePendingMeta(uid: string): boolean {
  const q = readPendingQueue(uid);
  q.metaDirty = true;
  q.metaUpdatedAtMs = Math.max(Date.now(), (q.metaUpdatedAtMs ?? 0) + 1);
  return writePendingQueue(uid, q);
}

/**
 * Removes ONLY the exact mutations already flushed in `syncedSnapshot`, preserving
 * any newer edits, deletes, clear-alls, or meta updates queued while sync was in flight.
 */
export function reconcilePendingQueueAfterSync(
  uid: string,
  syncedSnapshot: PendingSyncQueue,
  metaSynced: boolean
): void {
  const latest = readPendingQueue(uid);
  const next: PendingSyncQueue = {
    upserts: { ...latest.upserts },
    deletes: { ...latest.deletes },
    clearedAllAtMs:
      latest.clearedAllAtMs > syncedSnapshot.clearedAllAtMs ? latest.clearedAllAtMs : 0,
    metaDirty: latest.metaDirty,
    metaUpdatedAtMs: latest.metaUpdatedAtMs ?? 0,
  };

  for (const [id, syncedHabit] of Object.entries(syncedSnapshot.upserts)) {
    const cur = next.upserts[id];
    if (cur && (cur.updatedAtMs ?? 0) <= (syncedHabit.updatedAtMs ?? 0)) {
      delete next.upserts[id];
    }
  }

  for (const [id, syncedDel] of Object.entries(syncedSnapshot.deletes)) {
    const cur = next.deletes[id];
    if (cur && cur.deletedAtMs <= syncedDel.deletedAtMs) {
      delete next.deletes[id];
    }
  }

  if (metaSynced && (latest.metaUpdatedAtMs ?? 0) <= (syncedSnapshot.metaUpdatedAtMs ?? 0)) {
    next.metaDirty = false;
    next.metaUpdatedAtMs = 0;
  }

  if (hasPendingChanges(next)) {
    writePendingQueue(uid, next);
  } else {
    clearPendingQueue(uid);
  }
}
