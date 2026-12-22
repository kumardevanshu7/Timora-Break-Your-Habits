import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  type DocumentReference,
} from 'firebase/firestore';
import { getPastelColor } from '../config/colors';
import { MIN_USER_AGE } from '../config/legal';
import type { UserProfile } from '../store/useTimoraStore';
import type { Habit, SaiyanForm } from '../types';
import {
  ISO_DATE_RE,
  mergeLocalAndCloudHabits,
  safeNonNegativeInt,
  sanitizeFallLogs,
  sanitizeHabitFromCloud,
  sanitizeUserProfileFromCloud,
  VALID_ICON_IDS,
} from './cloudSanitize';
import { db } from './firebase';

export {
  mergeLocalAndCloudHabits,
  safeNonNegativeInt,
  sanitizeHabitFromCloud,
  sanitizeUserProfileFromCloud,
};

const BATCH_LIMIT = 450;

export interface CloudUserMeta {
  displayName?: string;
  reminderEnabled: boolean;
  reminderTime: string;
  previewSaiyanForm?: SaiyanForm;
  userProfile?: UserProfile | null;
}

export interface CloudUserSnapshot {
  habits: Habit[];
  meta: {
    userProfile: UserProfile | null;
    reminderEnabled?: boolean;
    reminderTime?: string;
  };
}

function serializeHabitPayload(h: Habit) {
  return {
    title: (h.title.trim() || 'Habit').slice(0, 80),
    note: (h.note || '').slice(0, 200),
    icon: VALID_ICON_IDS.has(h.icon) ? h.icon : 'sparkles',
    colorId: getPastelColor(h.colorId).id,
    days: safeNonNegativeInt(h.days),
    startedAtMs: safeNonNegativeInt(h.startedAtMs),
    fallLogs: sanitizeFallLogs(h.fallLogs),
    slips: safeNonNegativeInt(h.slips),
    bestDays: Math.max(safeNonNegativeInt(h.days), safeNonNegativeInt(h.bestDays)),
    createdAt: ISO_DATE_RE.test(h.createdAt)
      ? h.createdAt
      : new Date().toISOString().slice(0, 10),
    archived: Boolean(h.archived),
    checkedDates: Array.from(
      new Set(h.checkedDates.filter((s) => ISO_DATE_RE.test(s)))
    ).slice(0, 4000),
  };
}

function serializeUserMetaPayload(meta: CloudUserMeta) {
  const safeProfile = meta.userProfile
    ? {
        name: (meta.userProfile.name.trim() || 'Champion').slice(0, 40),
        biggestHabit: (meta.userProfile.biggestHabit || '').trim().slice(0, 60),
        gender: meta.userProfile.gender === 'girl' ? 'girl' : 'boy',
        age:
          typeof meta.userProfile.age === 'number' &&
          Number.isFinite(meta.userProfile.age) &&
          meta.userProfile.age >= MIN_USER_AGE &&
          meta.userProfile.age <= 99
            ? Math.floor(meta.userProfile.age)
            : null,
      }
    : null;

  return {
    displayName: (meta.displayName || safeProfile?.name || 'Timora User').slice(0, 80),
    reminderEnabled: Boolean(meta.reminderEnabled),
    reminderTime: (meta.reminderTime || '20:30').slice(0, 10),
    previewSaiyanForm: meta.previewSaiyanForm ?? 'none',
    userProfile: safeProfile,
    updatedAt: serverTimestamp(),
  };
}

async function commitChunked(
  ops: Array<{ type: 'set'; ref: DocumentReference; data: Record<string, unknown> } | { type: 'delete'; ref: DocumentReference }>
): Promise<void> {
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const slice = ops.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const op of slice) {
      if (op.type === 'set') {
        batch.set(op.ref, op.data);
      } else {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

/**
 * Updates only the user metadata document (`users/{uid}`).
 */
export async function pushUserMetaToCloud(uid: string, meta: CloudUserMeta): Promise<void> {
  await setDoc(doc(db, 'users', uid), serializeUserMetaPayload(meta), { merge: true });
}

/**
 * Full sync: saves `users/{uid}`, upserts all current local habits, and optionally
 * deletes remote habit docs that no longer exist locally (prevents zombie resurrection).
 */
export async function pushAllToCloud(
  uid: string,
  habits: Habit[],
  meta: CloudUserMeta,
  options?: { pruneRemoteDeletions?: boolean }
): Promise<void> {
  await pushUserMetaToCloud(uid, meta);

  const ops: Array<
    | { type: 'set'; ref: DocumentReference; data: Record<string, unknown> }
    | { type: 'delete'; ref: DocumentReference }
  > = [];

  const localIds = new Set(habits.map((h) => h.id));
  if (options?.pruneRemoteDeletions) {
    const snap = await getDocs(collection(db, 'users', uid, 'habits'));
    snap.forEach((docSnap) => {
      if (!localIds.has(docSnap.id)) {
        ops.push({ type: 'delete', ref: docSnap.ref });
      }
    });
  }

  for (const h of habits) {
    ops.push({
      type: 'set',
      ref: doc(db, 'users', uid, 'habits', h.id),
      data: serializeHabitPayload(h),
    });
  }

  if (ops.length > 0) {
    await commitChunked(ops);
  }
}

export async function upsertHabitToCloud(uid: string, habit: Habit): Promise<void> {
  const habitRef = doc(db, 'users', uid, 'habits', habit.id);
  await setDoc(habitRef, serializeHabitPayload(habit));
}

export async function deleteHabitFromCloud(uid: string, habitId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
}

export async function deleteAllHabitsFromCloud(uid: string): Promise<void> {
  const snap = await getDocs(collection(db, 'users', uid, 'habits'));
  const ops = snap.docs.map((d) => ({ type: 'delete' as const, ref: d.ref }));
  if (ops.length > 0) {
    await commitChunked(ops);
  }
}

/**
 * Permanently erases all Firestore documents belonging to `uid`:
 * `users/{uid}/habits/*`, `users/{uid}/logs/*`, and `users/{uid}`.
 */
export async function deleteAllUserCloudData(uid: string): Promise<void> {
  const ops: Array<{ type: 'delete'; ref: DocumentReference }> = [];
  const habitsSnap = await getDocs(collection(db, 'users', uid, 'habits'));
  habitsSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));

  const logsSnap = await getDocs(collection(db, 'users', uid, 'logs'));
  logsSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));

  ops.push({ type: 'delete', ref: doc(db, 'users', uid) });
  await commitChunked(ops);
}

/**
 * Pulls both habits and user metadata (`userProfile`, `reminderEnabled`, `reminderTime`).
 */
export async function pullUserSnapshotFromCloud(uid: string): Promise<CloudUserSnapshot> {
  const [userDoc, habitsSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(collection(db, 'users', uid, 'habits')),
  ]);

  const habits: Habit[] = [];
  habitsSnap.forEach((docSnap) => {
    habits.push(sanitizeHabitFromCloud(docSnap.id, docSnap.data() as Record<string, unknown>));
  });

  const userData = userDoc.exists() ? (userDoc.data() as Record<string, unknown>) : {};
  return {
    habits,
    meta: {
      userProfile: sanitizeUserProfileFromCloud(userData.userProfile),
      reminderEnabled:
        typeof userData.reminderEnabled === 'boolean'
          ? userData.reminderEnabled
          : undefined,
      reminderTime:
        typeof userData.reminderTime === 'string' ? userData.reminderTime : undefined,
    },
  };
}

export async function pullHabitsFromCloud(uid: string): Promise<Habit[]> {
  const snap = await pullUserSnapshotFromCloud(uid);
  return snap.habits;
}
