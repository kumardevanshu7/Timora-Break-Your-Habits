import {
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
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
  clampStartedAtMs,
  ISO_DATE_RE,
  mergeHabitsWithTombstones,
  mergeLocalAndCloudHabits,
  safeNonNegativeInt,
  safeOptionalPositiveInt,
  sanitizeEquippedCardIdFromCloud,
  sanitizeEquippedTitleIdFromCloud,
  sanitizeFallLogs,
  sanitizeHabitFromCloud,
  sanitizePinnedAchievementIdFromCloud,
  sanitizeShopIdsFromCloud,
  sanitizeUserProfileFromCloud,
  toLocalISODate,
  VALID_ICON_IDS,
} from './cloudSanitize';
import { db } from './firebase';

export {
  mergeHabitsWithTombstones,
  mergeLocalAndCloudHabits,
  safeNonNegativeInt,
  sanitizeHabitFromCloud,
  sanitizeUserProfileFromCloud,
};

const BATCH_LIMIT = 450;

export interface CloudUserMeta {
  displayName?: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
  previewSaiyanForm?: SaiyanForm;
  userProfile?: UserProfile | null;
  unlockedShopIds?: string[];
  spentXp?: number;
  equippedCardId?: string;
  equippedTitleId?: string;
  pinnedAchievementId?: string | null;
}

export interface CloudUserSnapshot {
  habits: Habit[];
  deletedHabits: Record<string, number>;
  meta: {
    userProfile: UserProfile | null;
    reminderEnabled?: boolean;
    reminderTime?: string;
    unlockedShopIds?: string[];
    spentXp?: number;
    equippedCardId?: string;
    equippedTitleId?: string;
    pinnedAchievementId?: string | null;
  };
}

/**
 * Strips all sensitive user text (`title`, `note`, `fallLogs`, `checkedDates`) when
 * writing a deletion tombstone. Uses `'deleted'` placeholder so writes remain valid
 * under existing `isNonEmptyString(data.title, 80)` Firestore rules immediately.
 */
function serializeTombstonePayload(deletedAtMs: number) {
  const safeDelMs = safeNonNegativeInt(deletedAtMs) || Date.now();
  return {
    title: 'deleted',
    note: '',
    icon: 'sparkles',
    colorId: 'sky-breeze',
    days: 0,
    startedAtMs: 0,
    fallLogs: [],
    slips: 0,
    bestDays: 0,
    createdAt: '1970-01-01',
    archived: true,
    archivedAtMs: null,
    updatedAtMs: safeDelMs,
    deletedAtMs: safeDelMs,
    checkedDates: [],
  };
}

function serializeHabitPayload(h: Habit) {
  const archivedAtMs = safeOptionalPositiveInt(h.archivedAtMs);
  const deletedAtMs = safeOptionalPositiveInt(h.deletedAtMs);
  const safeDates = Array.isArray(h.checkedDates) ? h.checkedDates : [];
  return {
    title: (h.title.trim() || 'Habit').slice(0, 80),
    note: (h.note || '').slice(0, 200),
    icon: VALID_ICON_IDS.has(h.icon) ? h.icon : 'sparkles',
    colorId: getPastelColor(h.colorId).id,
    days: safeNonNegativeInt(h.days),
    startedAtMs: clampStartedAtMs(h.startedAtMs, h.days),
    fallLogs: sanitizeFallLogs(h.fallLogs),
    slips: safeNonNegativeInt(h.slips),
    bestDays: Math.max(safeNonNegativeInt(h.days), safeNonNegativeInt(h.bestDays)),
    createdAt: ISO_DATE_RE.test(h.createdAt) ? h.createdAt : toLocalISODate(Date.now()),
    archived: Boolean(h.archived),
    archivedAtMs,
    updatedAtMs: safeNonNegativeInt(h.updatedAtMs),
    deletedAtMs,
    checkedDates: Array.from(
      new Set(safeDates.map(String).filter((s) => ISO_DATE_RE.test(s)))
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

  const payload: Record<string, unknown> = {
    displayName: (meta.displayName || safeProfile?.name || 'Timora User').slice(0, 80),
    updatedAt: serverTimestamp(),
  };

  if (typeof meta.reminderEnabled === 'boolean') {
    payload.reminderEnabled = meta.reminderEnabled;
  }
  if (typeof meta.reminderTime === 'string' && meta.reminderTime.trim().length > 0) {
    payload.reminderTime = meta.reminderTime.trim().slice(0, 10);
  }

  // Never overwrite an existing cloud userProfile with null on partial/empty merges.
  if (safeProfile !== null) {
    payload.userProfile = safeProfile;
  }

  const cleanShopIds = sanitizeShopIdsFromCloud(meta.unlockedShopIds);
  if (cleanShopIds) payload.unlockedShopIds = cleanShopIds.slice(0, 64);
  if (typeof meta.spentXp === 'number' && Number.isFinite(meta.spentXp) && meta.spentXp >= 0) {
    payload.spentXp = Math.floor(meta.spentXp);
  }
  const cleanCardId = sanitizeEquippedCardIdFromCloud(meta.equippedCardId);
  if (cleanCardId) payload.equippedCardId = cleanCardId;
  const cleanTitleId = sanitizeEquippedTitleIdFromCloud(meta.equippedTitleId);
  if (cleanTitleId) payload.equippedTitleId = cleanTitleId;
  const cleanPin = sanitizePinnedAchievementIdFromCloud(meta.pinnedAchievementId);
  if (cleanPin !== undefined) payload.pinnedAchievementId = cleanPin;

  return payload;
}

async function commitChunked(
  ops: Array<
    | { type: 'set'; ref: DocumentReference; data: Record<string, unknown> }
    | { type: 'delete'; ref: DocumentReference }
  >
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
 * Pulls existing remote metadata first so `unlockedShopIds` is merged as a union
 * and `spentXp` keeps the max — preventing a fresh device from wiping shop purchases.
 */
export async function pushUserMetaToCloud(uid: string, meta: CloudUserMeta): Promise<void> {
  const ref = doc(db, 'users', uid);
  let mergedMeta: CloudUserMeta = meta;
  const existingSnap = await getDoc(ref);
  if (existingSnap.exists()) {
    const remote = existingSnap.data() as Record<string, unknown>;
    const remoteShopIds = sanitizeShopIdsFromCloud(remote.unlockedShopIds) ?? [];
    const localShopIds = sanitizeShopIdsFromCloud(meta.unlockedShopIds) ?? [];
    const mergedShopIds =
      remoteShopIds.length > 0 || localShopIds.length > 0
        ? Array.from(new Set([...remoteShopIds, ...localShopIds]))
        : undefined;
    const remoteSpent =
      typeof remote.spentXp === 'number' && Number.isFinite(remote.spentXp) && remote.spentXp >= 0
        ? Math.floor(remote.spentXp)
        : 0;
    const localSpent =
      typeof meta.spentXp === 'number' && Number.isFinite(meta.spentXp) && meta.spentXp >= 0
        ? Math.floor(meta.spentXp)
        : 0;
    const mergedSpent =
      remote.spentXp !== undefined || meta.spentXp !== undefined
        ? Math.max(remoteSpent, localSpent)
        : undefined;
    mergedMeta = {
      ...meta,
      ...(mergedShopIds ? { unlockedShopIds: mergedShopIds } : {}),
      ...(mergedSpent !== undefined ? { spentXp: mergedSpent } : {}),
    };
  }
  await setDoc(ref, serializeUserMetaPayload(mergedMeta), { merge: true });
}

/**
 * Pushes only merged habit upserts and deletion tombstones (never prunes unknown remote docs!).
 */
export async function pushHabitsDeltaToCloud(
  uid: string,
  upserts: Habit[],
  tombstones: Array<Pick<Habit, 'id'> & { deletedAtMs?: number | null; updatedAtMs?: number }> = []
): Promise<void> {
  const ops: Array<{ type: 'set'; ref: DocumentReference; data: Record<string, unknown> }> = [];
  for (const h of upserts) {
    ops.push({
      type: 'set',
      ref: doc(db, 'users', uid, 'habits', h.id),
      data: serializeHabitPayload({ ...h, deletedAtMs: null }),
    });
  }
  for (const t of tombstones) {
    const delMs = Math.max(
      safeNonNegativeInt(t.deletedAtMs) || Date.now(),
      safeNonNegativeInt(t.updatedAtMs)
    );
    ops.push({
      type: 'set',
      ref: doc(db, 'users', uid, 'habits', t.id),
      data: serializeTombstonePayload(delMs),
    });
  }
  if (ops.length > 0) {
    await commitChunked(ops);
  }
}

/**
 * Saves `users/{uid}` and upserts the provided habits (non-destructive: never deletes remote docs).
 */
export async function pushAllToCloud(
  uid: string,
  habits: Habit[],
  meta: CloudUserMeta
): Promise<void> {
  await pushUserMetaToCloud(uid, meta);
  await pushHabitsDeltaToCloud(uid, habits, []);
}

export async function upsertHabitToCloud(uid: string, habit: Habit): Promise<void> {
  const habitRef = doc(db, 'users', uid, 'habits', habit.id);
  await setDoc(habitRef, serializeHabitPayload({ ...habit, deletedAtMs: null }));
}

export async function writeHabitTombstoneToCloud(
  uid: string,
  habit: Habit,
  deletedAtMs = Date.now()
): Promise<void> {
  const habitRef = doc(db, 'users', uid, 'habits', habit.id);
  await setDoc(habitRef, serializeTombstonePayload(deletedAtMs));
}

export async function deleteHabitFromCloud(uid: string, habitId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
}

/**
 * Marks all current remote (and local) habits as deleted with a `deletedAtMs` tombstone
 * so offline devices cannot resurrect cleared habits during future merges.
 */
export async function tombstoneAllHabitsInCloud(
  uid: string,
  localVictims: Array<Pick<Habit, 'id'> | string> = [],
  deletedAtMs = Date.now()
): Promise<void> {
  const snap = await getDocs(collection(db, 'users', uid, 'habits'));
  const ids = new Set<string>();
  for (const v of localVictims) {
    ids.add(typeof v === 'string' ? v : v.id);
  }
  const remoteNewer = new Set<string>();
  snap.forEach((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    if (safeNonNegativeInt(data.updatedAtMs) > deletedAtMs) {
      remoteNewer.add(docSnap.id);
    } else {
      ids.add(docSnap.id);
    }
  });
  for (const id of remoteNewer) {
    ids.delete(id);
  }

  const ops = Array.from(ids).map((id) => ({
    type: 'set' as const,
    ref: doc(db, 'users', uid, 'habits', id),
    data: serializeTombstonePayload(deletedAtMs),
  }));

  if (ops.length > 0) {
    await commitChunked(ops);
  }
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
  const [habitsSnap, logsSnap] = await Promise.all([
    getDocsFromServer(collection(db, 'users', uid, 'habits')),
    getDocsFromServer(collection(db, 'users', uid, 'logs')),
  ]);
  habitsSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));
  logsSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));

  ops.push({ type: 'delete', ref: doc(db, 'users', uid) });
  await commitChunked(ops);
}

/**
 * Pulls active habits, soft-delete tombstones, and user metadata (`userProfile`, reminders).
 */
export async function pullUserSnapshotFromCloud(uid: string): Promise<CloudUserSnapshot> {
  const [userDoc, habitsSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(collection(db, 'users', uid, 'habits')),
  ]);

  const habits: Habit[] = [];
  const deletedHabits: Record<string, number> = {};

  habitsSnap.forEach((docSnap) => {
    const h = sanitizeHabitFromCloud(docSnap.id, docSnap.data() as Record<string, unknown>);
    const delMs = h.deletedAtMs ?? 0;
    const updMs = h.updatedAtMs ?? 0;
    if (delMs > 0 && delMs >= updMs) {
      deletedHabits[docSnap.id] = delMs;
    } else {
      habits.push(h);
    }
  });

  const userData = userDoc.exists() ? (userDoc.data() as Record<string, unknown>) : {};
  return {
    habits,
    deletedHabits,
    meta: {
      userProfile: sanitizeUserProfileFromCloud(userData.userProfile),
      reminderEnabled:
        typeof userData.reminderEnabled === 'boolean'
          ? userData.reminderEnabled
          : undefined,
      reminderTime:
        typeof userData.reminderTime === 'string' ? userData.reminderTime : undefined,
      unlockedShopIds: sanitizeShopIdsFromCloud(userData.unlockedShopIds),
      spentXp:
        typeof userData.spentXp === 'number' && Number.isFinite(userData.spentXp) && userData.spentXp >= 0
          ? Math.floor(userData.spentXp)
          : undefined,
      equippedCardId: sanitizeEquippedCardIdFromCloud(userData.equippedCardId),
      equippedTitleId: sanitizeEquippedTitleIdFromCloud(userData.equippedTitleId),
      pinnedAchievementId: sanitizePinnedAchievementIdFromCloud(userData.pinnedAchievementId),
    },
  };
}

export async function pullHabitsFromCloud(uid: string): Promise<Habit[]> {
  const snap = await pullUserSnapshotFromCloud(uid);
  return snap.habits;
}
