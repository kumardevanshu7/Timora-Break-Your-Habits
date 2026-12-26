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
}

const EMPTY_QUEUE = (): PendingSyncQueue => ({
  upserts: {},
  deletes: {},
  clearedAllAtMs: 0,
  metaDirty: false,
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
  const stamped: Habit = {
    ...habit,
    // Always stay strictly newer than any prior offline Clear All (prevents same-ms loss).
    updatedAtMs: Math.max(Date.now(), habit.updatedAtMs ?? 0, q.clearedAllAtMs + 1),
    deletedAtMs: null,
  };
  q.upserts[habit.id] = stamped;
  const existingDel = q.deletes[habit.id];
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
  return writePendingQueue(uid, q);
}
