import type { Habit } from '../types';

export interface PendingDeleteEntry {
  deletedAtMs: number;
  habit: Habit;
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

export function getPendingQueueKey(uid: string): string {
  return `timora-pending-${uid}`;
}

export function readPendingQueue(uid: string): PendingSyncQueue {
  try {
    const raw = localStorage.getItem(getPendingQueueKey(uid));
    if (!raw) return EMPTY_QUEUE();
    const parsed = JSON.parse(raw) as Partial<PendingSyncQueue>;
    return {
      upserts: parsed.upserts && typeof parsed.upserts === 'object' ? parsed.upserts : {},
      deletes: parsed.deletes && typeof parsed.deletes === 'object' ? parsed.deletes : {},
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

export function writePendingQueue(uid: string, queue: PendingSyncQueue): void {
  try {
    localStorage.setItem(getPendingQueueKey(uid), JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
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

export function enqueuePendingUpsert(uid: string, habit: Habit): void {
  const q = readPendingQueue(uid);
  const stamped: Habit = {
    ...habit,
    updatedAtMs: Math.max(Date.now(), habit.updatedAtMs ?? 0),
    deletedAtMs: null,
  };
  q.upserts[habit.id] = stamped;
  // Re-adding or updating supersedes an older pending delete
  const existingDel = q.deletes[habit.id];
  if (existingDel && (stamped.updatedAtMs ?? 0) > existingDel.deletedAtMs) {
    delete q.deletes[habit.id];
  }
  writePendingQueue(uid, q);
}

export function enqueuePendingDelete(
  uid: string,
  habit: Habit,
  deletedAtMs = Date.now()
): void {
  const q = readPendingQueue(uid);
  delete q.upserts[habit.id];
  q.deletes[habit.id] = {
    deletedAtMs,
    habit: {
      ...habit,
      updatedAtMs: deletedAtMs,
      deletedAtMs,
    },
  };
  writePendingQueue(uid, q);
}

export function enqueuePendingClearAll(
  uid: string,
  victims: Habit[],
  clearedAtMs = Date.now()
): void {
  const q = readPendingQueue(uid);
  q.upserts = {};
  q.clearedAllAtMs = Math.max(q.clearedAllAtMs, clearedAtMs);
  for (const h of victims) {
    q.deletes[h.id] = {
      deletedAtMs: clearedAtMs,
      habit: {
        ...h,
        updatedAtMs: clearedAtMs,
        deletedAtMs: clearedAtMs,
      },
    };
  }
  writePendingQueue(uid, q);
}

export function enqueuePendingMeta(uid: string): void {
  const q = readPendingQueue(uid);
  q.metaDirty = true;
  writePendingQueue(uid, q);
}
