import { format } from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  didCrossMilestone,
  getHabitSaiyanForm,
  getLevelInfo,
  SUPER_SAIYAN_DAY,
} from '../config/levels';
import { getEvolutionStageForLevel, type CharacterGender } from '../config/evolution';
import {
  createDemoLoadOutHabits,
  getLoadOutPreset,
  type LoadOutHabit,
} from '../config/loadOut';
import {
  LOAD_OUT_BODY_TEMPLATES,
  type LoadOutBodyTemplateId,
} from '../config/loadOutBodyTemplates';
import { MIN_USER_AGE } from '../config/legal';
import { OTA_CONFIG } from '../config/otaConfig';
import { computeOverallLevel, MAX_OVERALL_LEVEL } from '../config/overallLevels';
import { getPastelColor } from '../config/colors';
import { inferHabitIconFromTitle } from '../config/icons';
import { isNoFapHabit, NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import {
  DEFAULT_CARD_ID,
  DEFAULT_TITLE_ID,
  getDefaultUnlockedShopIds,
  getShopItemCost,
  SHOP_CARD_THEMES,
  SHOP_TITLE_BADGES,
} from '../config/xpShop';
import type {
  ActiveTab,
  CelebrationPayload,
  FallLogEntry,
  FilterMode,
  Habit,
  HabitIconId,
} from '../types';
import {
  buildCleanDateList,
  getCompletedDaysFromElapsed,
  getHabitElapsedMs,
  MS_PER_DAY,
} from '../utils/timer';

function migrateHabit(h: Habit, nowMs = Date.now()): Habit {
  const days = typeof h.days === 'number' && Number.isFinite(h.days) && h.days >= 0 ? Math.floor(h.days) : 0;
  const startedAtMs =
    typeof h.startedAtMs === 'number' && Number.isFinite(h.startedAtMs) && h.startedAtMs > 0
      ? h.startedAtMs
      : nowMs - days * MS_PER_DAY;
  const fallLogs = Array.isArray(h.fallLogs) ? h.fallLogs : [];
  const updatedAtMs =
    typeof h.updatedAtMs === 'number' && Number.isFinite(h.updatedAtMs) && h.updatedAtMs > 0
      ? Math.floor(h.updatedAtMs)
      : undefined;
  const archivedAtMs =
    typeof h.archivedAtMs === 'number' && Number.isFinite(h.archivedAtMs) && h.archivedAtMs > 0
      ? Math.floor(h.archivedAtMs)
      : null;
  const deletedAtMs =
    typeof h.deletedAtMs === 'number' && Number.isFinite(h.deletedAtMs) && h.deletedAtMs > 0
      ? Math.floor(h.deletedAtMs)
      : null;
  return {
    ...h,
    days,
    bestDays: Math.max(days, typeof h.bestDays === 'number' && Number.isFinite(h.bestDays) ? h.bestDays : 0),
    slips: typeof h.slips === 'number' && Number.isFinite(h.slips) && h.slips >= 0 ? Math.floor(h.slips) : 0,
    startedAtMs,
    fallLogs,
    archivedAtMs,
    updatedAtMs,
    deletedAtMs,
    checkedDates: Array.isArray(h.checkedDates) ? h.checkedDates : [],
  };
}

function mergeCheckedDates(existing: string[], added: string[]): string[] {
  return Array.from(new Set([...existing, ...added])).sort().slice(-4000);
}

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export interface UserProfile {
  name: string;
  age: number | null;
  biggestHabit: string;
  gender: CharacterGender;
}

interface PrevBestEntry {
  date: string;
  bestDays: number;
}

/** Per-account isolated local cache key so Account A, Account B, and Guest never collide. */
export function getAccountCacheKey(uid: string): string {
  return `timora-acct-${uid}`;
}

const VALID_LOAD_OUT_TEMPLATES = new Set<string>(
  LOAD_OUT_BODY_TEMPLATES.map((t) => t.id)
);

function sanitizeLoadOutHabits(raw: unknown): LoadOutHabit[] {
  if (!Array.isArray(raw)) return [];
  const out: LoadOutHabit[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const it = entry as Partial<LoadOutHabit>;
    if (typeof it.id !== 'string' || !it.id.trim()) continue;
    const preset = getLoadOutPreset(typeof it.presetId === 'string' ? it.presetId : '');
    const createdAtMs =
      typeof it.createdAtMs === 'number' && Number.isFinite(it.createdAtMs) && it.createdAtMs > 0
        ? Math.floor(it.createdAtMs)
        : Date.now();
    const startedAtMs =
      typeof it.startedAtMs === 'number' && Number.isFinite(it.startedAtMs) && it.startedAtMs > 0
        ? Math.floor(it.startedAtMs)
        : createdAtMs;
    out.push({
      id: it.id,
      presetId: preset.id,
      title: typeof it.title === 'string' && it.title.trim() ? it.title.trim().slice(0, 40) : preset.label,
      category: preset.category,
      icon: preset.icon,
      days:
        typeof it.days === 'number' && Number.isFinite(it.days) && it.days >= 0
          ? Math.floor(it.days)
          : 0,
      startedAtMs,
      dropAnimNonce:
        typeof it.dropAnimNonce === 'number' && Number.isFinite(it.dropAnimNonce) && it.dropAnimNonce >= 0
          ? Math.floor(it.dropAnimNonce)
          : 1,
      createdAtMs,
    });
  }
  return out;
}

export interface AccountLocalCachePayload {
  habits: Habit[];
  userProfile: UserProfile | null;
  reminderEnabled: boolean;
  reminderTime: string;
  spentXp?: number;
  unlockedShopIds?: string[];
  equippedCardId?: string;
  equippedTitleId?: string;
  pinnedAchievementId?: string | null;
  loadOutHabits?: LoadOutHabit[];
  loadOutBodyTemplate?: LoadOutBodyTemplateId;
}

export function saveAccountLocalCache(
  uid: string,
  payload: AccountLocalCachePayload
): void {
  try {
    localStorage.setItem(getAccountCacheKey(uid), JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function readAccountLocalCache(
  uid: string
): Partial<AccountLocalCachePayload> & { habits: Habit[]; userProfile: UserProfile | null } | null {
  try {
    const raw = localStorage.getItem(getAccountCacheKey(uid));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function deleteAccountLocalCache(uid: string): void {
  try {
    localStorage.removeItem(getAccountCacheKey(uid));
  } catch {
    // ignore
  }
}

function buildCelebrationsForDelta(
  habit: Habit,
  prevDays: number,
  newDays: number,
  prevOverall: number,
  nextOverall: number
): CelebrationPayload[] {
  const queue: CelebrationPayload[] = [];
  const didLevelUp = didCrossMilestone(prevDays, newDays);
  const didUnlockSSJ = prevDays < SUPER_SAIYAN_DAY && newDays >= SUPER_SAIYAN_DAY;
  const level = getLevelInfo(newDays);
  const colorHex = getPastelColor(habit.colorId).fill;
  const prevForm = getHabitSaiyanForm(prevDays);
  const newForm = getHabitSaiyanForm(newDays);
  const unlockedNewForm = newForm !== 'none' && newForm !== prevForm;
  const didUnlockRedFlame =
    prevDays < NOFAP_STREAK_UNLOCK_DAYS &&
    newDays >= NOFAP_STREAK_UNLOCK_DAYS &&
    (habit.icon === 'flame' || isNoFapHabit(habit));

  if (didUnlockSSJ || unlockedNewForm) {
    queue.push({
      habitId: habit.id,
      habitTitle: habit.title,
      colorHex:
        newForm === 'blue'
          ? '#67E8F9'
          : newForm === 'rose'
            ? '#F9A8D4'
            : '#FDE047',
      newDays,
      previousDays: prevDays,
      level,
      isSuperSaiyanUnlock: true,
      kind: 'habit',
      saiyanForm: newForm,
    });
  } else if (didUnlockRedFlame) {
    queue.push({
      habitId: habit.id,
      habitTitle: habit.title,
      colorHex: '#EF4444',
      newDays,
      previousDays: prevDays,
      level,
      isSuperSaiyanUnlock: false,
      isRedFlameUnlock: true,
      kind: 'habit',
    });
  } else if (didLevelUp) {
    queue.push({
      habitId: habit.id,
      habitTitle: habit.title,
      colorHex,
      newDays,
      previousDays: prevDays,
      level,
      isSuperSaiyanUnlock: false,
      kind: 'habit',
    });
  }

  const prevStage = getEvolutionStageForLevel(prevOverall);
  const nextStage = getEvolutionStageForLevel(nextOverall);
  if (nextStage.stage > prevStage.stage) {
    queue.push({
      habitId: `evo-${nextStage.stage}`,
      habitTitle: `Stage ${nextStage.stage}: ${nextStage.label}`,
      colorHex: nextStage.accentColor,
      newDays: nextOverall,
      previousDays: prevOverall,
      level: getLevelInfo(newDays),
      isSuperSaiyanUnlock: nextOverall >= 50,
      kind: 'overall',
      overallLevel: nextOverall,
      overallTargetDays: nextOverall,
      isEvolutionStageUnlock: true,
      saiyanForm:
        nextStage.aura === 'rose'
          ? 'rose'
          : nextStage.aura === 'blue'
            ? 'blue'
            : nextStage.aura === 'ssj3'
              ? 'ssj3'
              : nextStage.aura === 'ssj2'
                ? 'ssj2'
                : nextStage.aura === 'ssj1'
                  ? 'ssj1'
                  : 'none',
    });
  } else if (nextOverall > prevOverall && nextOverall < MAX_OVERALL_LEVEL) {
    // Celebrate EVERY single overall level-up (Lv 2, Lv 3, Lv 4...)!
    queue.push({
      habitId: `overall-lv-${nextOverall}`,
      habitTitle: `Overall Level ${nextOverall} Reached!`,
      colorHex: nextStage.accentColor,
      newDays: nextOverall,
      previousDays: prevOverall,
      level: getLevelInfo(newDays),
      isSuperSaiyanUnlock: false,
      kind: 'overall',
      overallLevel: nextOverall,
      overallTargetDays: nextOverall,
      isEvolutionStageUnlock: false,
    });
  }

  if (prevOverall < MAX_OVERALL_LEVEL && nextOverall >= MAX_OVERALL_LEVEL) {
    queue.push({
      habitId: 'evo-max-100',
      habitTitle: 'Level 100 Max Legend Achieved!',
      colorHex: '#F9A8D4',
      newDays: MAX_OVERALL_LEVEL,
      previousDays: prevOverall,
      level: getLevelInfo(newDays),
      isSuperSaiyanUnlock: true,
      kind: 'overall',
      overallLevel: MAX_OVERALL_LEVEL,
      overallTargetDays: MAX_OVERALL_LEVEL,
      isEvolutionStageUnlock: true,
      saiyanForm: 'rose',
    });
  }

  return queue;
}

function createSandboxHabits(nowMs = Date.now()): Habit[] {
  const mk = (
    id: string,
    title: string,
    icon: HabitIconId,
    colorId: string,
    days: number
  ): Habit => ({
    id,
    title,
    note: 'Sandbox test habit — safe from your real progress.',
    icon,
    colorId,
    days,
    startedAtMs: nowMs - days * MS_PER_DAY - 300_000,
    fallLogs: [],
    checkedDates: buildCleanDateList(nowMs - days * MS_PER_DAY, nowMs),
    slips: 0,
    bestDays: days,
    createdAt: format(new Date(nowMs - days * MS_PER_DAY), 'yyyy-MM-dd'),
    updatedAtMs: nowMs,
    archivedAtMs: null,
    deletedAtMs: null,
  });
  return [
    mk('demo-nofap', 'NoFap (Demo)', 'flame', 'coral-blush', 8),
    mk('demo-junk', 'No Junk Food (Demo)', 'junk-food', 'apricot-milk', 6),
    mk('demo-insta', 'No Instagram (Demo)', 'insta', 'lavender-silk', 49),
    mk('demo-sugar', 'No Sugar (Demo)', 'candy-off', 'mint-pop', 2),
  ];
}

interface TimoraState {
  habits: Habit[];
  /** Completely isolated Sandbox workspace habits — NEVER synced to Firestore or mixed with real habits! */
  demoHabits: Habit[];
  /** Real locally persisted Load Out Beta items (isolated per account, never mixed with Sandbox). */
  loadOutHabits: LoadOutHabit[];
  /** Persisted Load Out body silhouette template choice. */
  loadOutBodyTemplate: LoadOutBodyTemplateId;
  /** Completely isolated Admin Demo Load Out items — NEVER synced to Firestore or mixed with real habits! */
  demoLoadOutHabits: LoadOutHabit[];
  userProfile: UserProfile | null;
  hasSeenOnboarding: boolean;
  lastSeenAppVersionCode: number;
  showOnboardingOverlay: boolean;
  activeTab: ActiveTab;
  filterMode: FilterMode;
  demoMode: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  celebrationQueue: CelebrationPayload[];
  lastSlipHabitTitle: string | null;
  prevBestBeforeToday: Record<string, PrevBestEntry>;
  spentXp: number;
  unlockedShopIds: string[];
  equippedCardId: string;
  equippedTitleId: string;
  pinnedAchievementId: string | null;
  /** Permanently saved achievement IDs so unlocked badges never re-lock after a Fall */
  unlockedAchievementIds: string[];

  unlockShopItem: (
    id: string,
    totalEarnedXp: number
  ) => { ok: boolean; reason?: 'owned' | 'insufficient_xp' | 'invalid_item' };
  equipShopItem: (id: string, kind: 'card' | 'title') => void;
  setPinnedAchievementId: (id: string | null) => void;
  recordUnlockedAchievements: (ids: string[]) => void;

  completeOnboarding: () => void;
  saveUserProfile: (profile: UserProfile) => void;
  setGender: (gender: CharacterGender) => void;
  replayOnboarding: () => void;
  replaceHabitsFromCloud: (habits: Habit[]) => void;
  applyCloudMeta: (meta: {
    userProfile?: UserProfile | null;
    reminderEnabled?: boolean;
    reminderTime?: string;
    unlockedShopIds?: string[];
    spentXp?: number;
    equippedCardId?: string;
    equippedTitleId?: string;
    pinnedAchievementId?: string | null;
  }) => void;
  resetLocalAccountSession: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setFilterMode: (mode: FilterMode) => void;
  setDemoMode: (enabled: boolean) => void;
  setLoadOutBodyTemplate: (tpl: LoadOutBodyTemplateId) => void;
  replaceLoadOutHabits: (items: LoadOutHabit[]) => void;
  addLoadOutHabit: (presetId: string) => LoadOutHabit;
  resetLoadOutHabitFall: (id: string) => void;
  removeLoadOutHabit: (id: string) => void;
  addDemoLoadOut: (presetId: string) => LoadOutHabit;
  advanceDemoLoadOutDays: (id: string, delta: number) => void;
  setDemoLoadOutDays: (id: string, days: number) => void;
  resetDemoLoadOutFall: (id: string) => void;
  replayDemoLoadOutDrop: (id: string) => void;
  removeDemoLoadOut: (id: string) => void;
  setReminder: (enabled: boolean, time?: string) => void;
  toggleArchiveHabit: (id: string) => Habit | null;
  clearCelebration: () => void;
  clearSlipToast: () => void;

  addHabit: (input: {
    title: string;
    note: string;
    icon: HabitIconId;
    colorId: string;
    startedAtMs?: number;
  }) => Habit | null;
  updateHabit: (
    id: string,
    patch: Partial<Pick<Habit, 'title' | 'note' | 'icon' | 'colorId' | 'startedAtMs'>>
  ) => Habit | null;
  deleteHabit: (id: string) => void;

  toggleTodayCheckIn: (
    id: string,
    dateOverride?: string
  ) => { didLevelUp: boolean; didUnlockSSJ: boolean; updated: Habit | null };
  syncElapsedTimers: (nowMs?: number) => Habit[];
  advanceDemoDay: (
    id: string,
    todayOverride?: string
  ) => { didLevelUp: boolean; didUnlockSSJ: boolean; updated: Habit | null };
  boostTop5DemoDay: (todayOverride?: string) => Habit[];
  recordFall: (
    id: string,
    reason: string,
    xpPenalty: number,
    elapsedMs: number,
    nowMs?: number
  ) => Habit | null;
  recordSlipReset: (id: string, todayOverride?: string) => Habit | null;
  clearAllHabits: () => void;
}

export const useTimoraStore = create<TimoraState>()(
  persist(
    (set, get) => ({
      habits: [],
      demoHabits: [],
      loadOutHabits: [],
      loadOutBodyTemplate: 'classic',
      demoLoadOutHabits: [],
      userProfile: null,
      hasSeenOnboarding: false,
      lastSeenAppVersionCode: 0,
      showOnboardingOverlay: true,
      activeTab: 'today',
      filterMode: 'all',
      demoMode: false,
      reminderEnabled: false,
      reminderTime: '20:30',
      celebrationQueue: [],
      lastSlipHabitTitle: null,
      prevBestBeforeToday: {},
      spentXp: 0,
      unlockedShopIds: getDefaultUnlockedShopIds(),
      equippedCardId: DEFAULT_CARD_ID,
      equippedTitleId: DEFAULT_TITLE_ID,
      pinnedAchievementId: null,
      unlockedAchievementIds: [],

      setPinnedAchievementId: (id) => set({ pinnedAchievementId: id }),

      recordUnlockedAchievements: (ids) => {
        if (!Array.isArray(ids) || ids.length === 0) return;
        set((state) => {
          const existing = Array.isArray(state.unlockedAchievementIds)
            ? state.unlockedAchievementIds
            : [];
          const next = new Set(existing);
          let added = false;
          for (const id of ids) {
            if (typeof id === 'string' && id && !next.has(id)) {
              next.add(id);
              added = true;
            }
          }
          return added ? { unlockedAchievementIds: Array.from(next) } : state;
        });
      },

      unlockShopItem: (id, totalEarnedXp) => {
        const state = get();
        if (state.unlockedShopIds.includes(id)) {
          return { ok: false, reason: 'owned' };
        }
        const cost = getShopItemCost(id);
        if (cost === null) {
          return { ok: false, reason: 'invalid_item' };
        }
        const spendable = Math.max(0, totalEarnedXp - state.spentXp);
        if (cost > spendable) {
          return { ok: false, reason: 'insufficient_xp' };
        }
        set({
          spentXp: state.spentXp + cost,
          unlockedShopIds: [...state.unlockedShopIds, id],
        });
        return { ok: true };
      },

      equipShopItem: (id, kind) => {
        const state = get();
        if (!state.unlockedShopIds.includes(id)) return;
        if (kind === 'card') {
          if (!SHOP_CARD_THEMES.some((c) => c.id === id)) return;
          set({ equippedCardId: id });
        } else {
          if (!SHOP_TITLE_BADGES.some((t) => t.id === id)) return;
          set({ equippedTitleId: id });
        }
      },

      completeOnboarding: () =>
        set({
          hasSeenOnboarding: true,
          lastSeenAppVersionCode: OTA_CONFIG.currentVersionCode,
          showOnboardingOverlay: false,
        }),

      saveUserProfile: (profile) =>
        set((state) => {
          const cleanName = profile.name.trim();
          const cleanHabit = profile.biggestHabit.trim();
          const safeAge =
            typeof profile.age === 'number' &&
            Number.isFinite(profile.age) &&
            profile.age >= MIN_USER_AGE &&
            profile.age <= 99
              ? Math.floor(profile.age)
              : null;

          const nextProfile: UserProfile = {
            name: cleanName || 'Champion',
            age: safeAge,
            biggestHabit: cleanHabit,
            gender: profile.gender === 'girl' ? 'girl' : 'boy',
          };

          if (!cleanHabit) {
            return { userProfile: nextProfile };
          }
          const formattedTitle = /^no\s+/i.test(cleanHabit)
            ? cleanHabit
            : `No ${cleanHabit}`;
          const existingIdx = state.habits.findIndex(
            (h) => h.title.toLowerCase() === formattedTitle.toLowerCase()
          );
          if (existingIdx >= 0) {
            const existing = { ...state.habits[existingIdx], updatedAtMs: Date.now() };
            const rest = state.habits.filter((_, idx) => idx !== existingIdx);
            return {
              userProfile: nextProfile,
              habits: [existing, ...rest],
            };
          }
          const nowMs = Date.now();
          const newHabit: Habit = {
            id: `habit-focus-${nowMs}`,
            title: formattedTitle.slice(0, 40),
            note: 'My #1 habit to break first.',
            icon: inferHabitIconFromTitle(formattedTitle),
            colorId: nextProfile.gender === 'girl' ? 'sakura' : 'sky-breeze',
            days: 0,
            startedAtMs: nowMs,
            fallLogs: [],
            checkedDates: [],
            slips: 0,
            bestDays: 0,
            createdAt: getTodayISO(),
            updatedAtMs: nowMs,
            archivedAtMs: null,
            deletedAtMs: null,
          };
          return {
            userProfile: nextProfile,
            habits: [newHabit, ...state.habits],
          };
        }),

      setGender: (gender) =>
        set((state) => ({
          userProfile: state.userProfile
            ? { ...state.userProfile, gender }
            : { name: 'Champion', age: null, biggestHabit: '', gender },
        })),

      replayOnboarding: () => set({ showOnboardingOverlay: true }),

      replaceHabitsFromCloud: (cloudHabits) =>
        set({
          habits: cloudHabits
            .filter((h) => !h.id.startsWith('seed-'))
            .map((h) => migrateHabit(h)),
          filterMode: 'all',
        }),

      applyCloudMeta: (meta) =>
        set((state) => {
          const nextUnlocked = Array.isArray(meta.unlockedShopIds)
            ? Array.from(new Set([...getDefaultUnlockedShopIds(), ...meta.unlockedShopIds]))
            : state.unlockedShopIds;
          const nextSpent =
            typeof meta.spentXp === 'number' && Number.isFinite(meta.spentXp) && meta.spentXp >= 0
              ? Math.floor(meta.spentXp)
              : state.spentXp;
          const nextCard =
            meta.equippedCardId && nextUnlocked.includes(meta.equippedCardId)
              ? meta.equippedCardId
              : state.equippedCardId;
          const nextTitle =
            meta.equippedTitleId && nextUnlocked.includes(meta.equippedTitleId)
              ? meta.equippedTitleId
              : state.equippedTitleId;
          return {
            userProfile:
              meta.userProfile !== undefined && meta.userProfile !== null
                ? meta.userProfile
                : state.userProfile,
            reminderEnabled:
              typeof meta.reminderEnabled === 'boolean'
                ? meta.reminderEnabled
                : state.reminderEnabled,
            reminderTime:
              typeof meta.reminderTime === 'string' && meta.reminderTime.trim()
                ? meta.reminderTime
                : state.reminderTime,
            unlockedShopIds: nextUnlocked,
            spentXp: nextSpent,
            equippedCardId: nextCard,
            equippedTitleId: nextTitle,
            pinnedAchievementId:
              meta.pinnedAchievementId !== undefined
                ? meta.pinnedAchievementId
                : state.pinnedAchievementId,
          };
        }),

      resetLocalAccountSession: () =>
        set({
          habits: [],
          demoHabits: [],
          loadOutHabits: [],
          demoLoadOutHabits: [],
          demoMode: false,
          userProfile: null,
          filterMode: 'all',
          activeTab: 'today',
          reminderEnabled: false,
          reminderTime: '20:30',
          celebrationQueue: [],
          lastSlipHabitTitle: null,
          prevBestBeforeToday: {},
          spentXp: 0,
          unlockedShopIds: getDefaultUnlockedShopIds(),
          equippedCardId: DEFAULT_CARD_ID,
          equippedTitleId: DEFAULT_TITLE_ID,
          pinnedAchievementId: null,
          unlockedAchievementIds: [],
        }),

      setActiveTab: (tab) => set({ activeTab: tab }),

      setFilterMode: (mode) => set({ filterMode: mode }),

      setDemoMode: (enabled) =>
        set((state) => ({
          demoMode: enabled,
          demoHabits: enabled
            ? state.demoHabits.length > 0
              ? state.demoHabits
              : createSandboxHabits()
            : [],
          demoLoadOutHabits: enabled
            ? state.demoLoadOutHabits.length > 0
              ? state.demoLoadOutHabits
              : createDemoLoadOutHabits()
            : [],
          filterMode: 'all',
          celebrationQueue: enabled ? state.celebrationQueue : [],
        })),

      setLoadOutBodyTemplate: (tpl) =>
        set({
          loadOutBodyTemplate: VALID_LOAD_OUT_TEMPLATES.has(tpl) ? tpl : 'classic',
        }),

      replaceLoadOutHabits: (items) =>
        set({ loadOutHabits: sanitizeLoadOutHabits(items) }),

      addLoadOutHabit: (presetId) => {
        const preset = getLoadOutPreset(presetId);
        const now = Date.now();
        const item: LoadOutHabit = {
          id: `lo-${now}-${Math.random().toString(36).slice(2, 6)}`,
          presetId: preset.id,
          title: preset.label,
          category: preset.category,
          icon: preset.icon,
          days: 0,
          startedAtMs: now,
          dropAnimNonce: 1,
          createdAtMs: now,
        };
        set((state) => ({
          loadOutHabits: [item, ...state.loadOutHabits],
        }));
        return item;
      },

      resetLoadOutHabitFall: (id) => {
        const now = Date.now();
        set((state) => ({
          loadOutHabits: state.loadOutHabits.map((it) =>
            it.id === id
              ? { ...it, days: 0, startedAtMs: now, dropAnimNonce: it.dropAnimNonce + 1 }
              : it
          ),
        }));
      },

      removeLoadOutHabit: (id) =>
        set((state) => ({
          loadOutHabits: state.loadOutHabits.filter((it) => it.id !== id),
        })),

      addDemoLoadOut: (presetId) => {
        const preset = getLoadOutPreset(presetId);
        const now = Date.now();
        const item: LoadOutHabit = {
          id: `demo-lo-${now}-${Math.random().toString(36).slice(2, 6)}`,
          presetId: preset.id,
          title: preset.label,
          category: preset.category,
          icon: preset.icon,
          days: 0,
          dropAnimNonce: 1,
          createdAtMs: now,
        };
        set((state) => ({
          demoLoadOutHabits: [item, ...state.demoLoadOutHabits],
        }));
        return item;
      },

      advanceDemoLoadOutDays: (id, delta) =>
        set((state) => {
          const safeDelta = Number.isFinite(delta) ? Math.floor(delta) : 0;
          return {
            demoLoadOutHabits: state.demoLoadOutHabits.map((it) =>
              it.id === id
                ? { ...it, days: Math.max(0, Math.min(365, it.days + safeDelta)) }
                : it
            ),
          };
        }),

      setDemoLoadOutDays: (id, days) =>
        set((state) => {
          const safeDays = Number.isFinite(days) ? Math.max(0, Math.min(365, Math.floor(days))) : 0;
          return {
            demoLoadOutHabits: state.demoLoadOutHabits.map((it) =>
              it.id === id ? { ...it, days: safeDays } : it
            ),
          };
        }),

      resetDemoLoadOutFall: (id) =>
        set((state) => ({
          demoLoadOutHabits: state.demoLoadOutHabits.map((it) =>
            it.id === id
              ? { ...it, days: 0, dropAnimNonce: it.dropAnimNonce + 1 }
              : it
          ),
        })),

      replayDemoLoadOutDrop: (id) =>
        set((state) => ({
          demoLoadOutHabits: state.demoLoadOutHabits.map((it) =>
            it.id === id
              ? { ...it, dropAnimNonce: it.dropAnimNonce + 1 }
              : it
          ),
        })),

      removeDemoLoadOut: (id) =>
        set((state) => ({
          demoLoadOutHabits: state.demoLoadOutHabits.filter((it) => it.id !== id),
        })),

      setReminder: (enabled, time) =>
        set((state) => ({
          reminderEnabled: enabled,
          reminderTime: time ?? state.reminderTime,
        })),

      toggleArchiveHabit: (id) => {
        let updated: Habit | null = null;
        const nowMs = Date.now();
        set((state) => {
          const key = state.demoMode ? 'demoHabits' : 'habits';
          const list = state[key];
          return {
            [key]: list.map((h) => {
              if (h.id !== id) return h;
              if (!h.archived) {
                updated = {
                  ...h,
                  archived: true,
                  archivedAtMs: nowMs,
                  updatedAtMs: nowMs,
                };
              } else {
                const pausedMs =
                  typeof h.archivedAtMs === 'number' && Number.isFinite(h.archivedAtMs) && h.archivedAtMs > 0
                    ? Math.max(0, nowMs - h.archivedAtMs)
                    : Math.max(0, nowMs - h.startedAtMs - h.days * MS_PER_DAY);
                const baseStart =
                  typeof h.startedAtMs === 'number' && Number.isFinite(h.startedAtMs) && h.startedAtMs > 0
                    ? h.startedAtMs
                    : nowMs - h.days * MS_PER_DAY;
                updated = {
                  ...h,
                  archived: false,
                  archivedAtMs: null,
                  startedAtMs: Math.min(nowMs, baseStart + pausedMs),
                  updatedAtMs: nowMs,
                };
              }
              return updated;
            }),
          } as Partial<TimoraState>;
        });
        return updated;
      },

      clearCelebration: () =>
        set((state) => ({
          celebrationQueue: state.celebrationQueue.slice(1),
        })),

      clearSlipToast: () => set({ lastSlipHabitTitle: null }),

      addHabit: ({ title, note, icon, colorId, startedAtMs }) => {
        const cleanTitle = title.trim().slice(0, 80);
        if (!cleanTitle) return null;
        const nowMs = Date.now();
        const minStartMs = Math.max(0, nowMs - 10 * 365 * MS_PER_DAY);
        const safeStart =
          typeof startedAtMs === 'number' && Number.isFinite(startedAtMs) && startedAtMs > 0
            ? Math.max(minStartMs, Math.min(nowMs, Math.floor(startedAtMs)))
            : nowMs;
        const initialDays = getCompletedDaysFromElapsed(nowMs - safeStart);
        const habit: Habit = {
          id: `habit-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanTitle,
          note: note.trim().slice(0, 200),
          icon,
          colorId,
          days: initialDays,
          startedAtMs: safeStart,
          fallLogs: [],
          checkedDates: buildCleanDateList(safeStart, nowMs),
          slips: 0,
          bestDays: initialDays,
          createdAt: getTodayISO(),
          updatedAtMs: nowMs,
          archivedAtMs: null,
          deletedAtMs: null,
        };
        set((state) => {
          const key = state.demoMode ? 'demoHabits' : 'habits';
          return { [key]: [habit, ...state[key]] } as Partial<TimoraState>;
        });
        return habit;
      },

      updateHabit: (id, patch) => {
        let updated: Habit | null = null;
        const nowMs = Date.now();
        const minStartMs = Math.max(0, nowMs - 10 * 365 * MS_PER_DAY);
        const sanitizedPatch = { ...patch };
        if (typeof sanitizedPatch.title === 'string') {
          const t = sanitizedPatch.title.trim().slice(0, 80);
          if (t) {
            sanitizedPatch.title = t;
          } else {
            delete sanitizedPatch.title;
          }
        }
        if (typeof sanitizedPatch.note === 'string') {
          sanitizedPatch.note = sanitizedPatch.note.trim().slice(0, 200);
        }
        set((state) => {
          const key = state.demoMode ? 'demoHabits' : 'habits';
          return {
            [key]: state[key].map((h) => {
              if (h.id !== id) return h;
              if (
                !h.archived &&
                typeof sanitizedPatch.startedAtMs === 'number' &&
                Number.isFinite(sanitizedPatch.startedAtMs) &&
                sanitizedPatch.startedAtMs > 0
              ) {
                const safeStart = Math.max(
                  minStartMs,
                  Math.min(nowMs, Math.floor(sanitizedPatch.startedAtMs))
                );
                const computedDays = getCompletedDaysFromElapsed(nowMs - safeStart);
                updated = {
                  ...h,
                  ...sanitizedPatch,
                  startedAtMs: safeStart,
                  days: computedDays,
                  bestDays: Math.max(h.bestDays, computedDays),
                  checkedDates: mergeCheckedDates(h.checkedDates, buildCleanDateList(safeStart, nowMs)),
                  updatedAtMs: nowMs,
                };
              } else {
                const { startedAtMs: _ignoredStart, ...safePatch } = sanitizedPatch;
                updated = {
                  ...h,
                  ...(h.archived ? safePatch : sanitizedPatch),
                  updatedAtMs: nowMs,
                };
              }
              return updated;
            }),
          } as Partial<TimoraState>;
        });
        return updated;
      },

      deleteHabit: (id) =>
        set((state) => {
          const nextPrevBest = { ...state.prevBestBeforeToday };
          delete nextPrevBest[id];
          const key = state.demoMode ? 'demoHabits' : 'habits';
          return {
            [key]: state[key].filter((h) => h.id !== id),
            prevBestBeforeToday: nextPrevBest,
          } as Partial<TimoraState>;
        }),

      toggleTodayCheckIn: (id, dateOverride) => {
        const targetDate = dateOverride ?? getTodayISO();
        const existing = get().habits.find((h) => h.id === id);
        if (!existing || existing.archived) {
          return { didLevelUp: false, didUnlockSSJ: false, updated: null };
        }

        const alreadyChecked = existing.checkedDates.includes(targetDate);
        if (alreadyChecked) {
          const nextDays = Math.max(0, existing.days - 1);
          const savedBest = get().prevBestBeforeToday[id];
          const restoredBest =
            savedBest && savedBest.date === targetDate
              ? Math.max(nextDays, savedBest.bestDays)
              : existing.bestDays;

          let updated: Habit | null = null;
          set((state) => {
            const nextPrevBest = { ...state.prevBestBeforeToday };
            delete nextPrevBest[id];
            return {
              habits: state.habits.map((h) => {
                if (h.id !== id) return h;
                updated = {
                  ...h,
                  days: nextDays,
                  bestDays: restoredBest,
                  checkedDates: h.checkedDates.filter((d) => d !== targetDate),
                  updatedAtMs: Date.now(),
                };
                return updated;
              }),
              prevBestBeforeToday: nextPrevBest,
            };
          });
          return { didLevelUp: false, didUnlockSSJ: false, updated };
        }

        const prevDays = existing.days;
        const newDays = prevDays + 1;
        const prevOverall = computeOverallLevel(get().habits.filter((h) => !h.archived)).level;

        let updated: Habit | null = null;
        const nextHabits = get().habits.map((h) => {
          if (h.id !== id) return h;
          updated = {
            ...h,
            days: newDays,
            bestDays: Math.max(h.bestDays, newDays),
            checkedDates: [...h.checkedDates, targetDate],
            updatedAtMs: Date.now(),
          };
          return updated;
        });

        const nextOverall = computeOverallLevel(nextHabits.filter((h) => !h.archived)).level;
        const queued = buildCelebrationsForDelta(
          existing,
          prevDays,
          newDays,
          prevOverall,
          nextOverall
        );

        set((state) => ({
          habits: nextHabits,
          prevBestBeforeToday: {
            ...state.prevBestBeforeToday,
            [id]: { date: targetDate, bestDays: existing.bestDays },
          },
          celebrationQueue:
            queued.length > 0
              ? [...state.celebrationQueue, ...queued]
              : state.celebrationQueue,
        }));

        return {
          didLevelUp: queued.length > 0,
          didUnlockSSJ: queued.some((q) => q.kind === 'habit' && q.isSuperSaiyanUnlock),
          updated,
        };
      },

      syncElapsedTimers: (nowMs = Date.now()) => {
        if (get().demoMode) return [];
        const current = get().habits;
        const prevOverall = computeOverallLevel(current.filter((h) => !h.archived)).level;
        const changed: Habit[] = [];
        const deltas: Array<{ habit: Habit; prevDays: number; newDays: number }> = [];

        const nextHabits = current.map((h) => {
          if (h.archived) return h;
          const elapsed = getHabitElapsedMs(h, nowMs);
          const computedDays = getCompletedDaysFromElapsed(elapsed);
          if (computedDays === h.days) return h;
          const nextDates = mergeCheckedDates(h.checkedDates, buildCleanDateList(h.startedAtMs, nowMs));
          const updatedHabit: Habit = {
            ...h,
            days: computedDays,
            bestDays: Math.max(h.bestDays, computedDays),
            checkedDates: nextDates,
            updatedAtMs: nowMs,
          };
          changed.push(updatedHabit);
          if (computedDays > h.days) {
            deltas.push({ habit: h, prevDays: h.days, newDays: computedDays });
          }
          return updatedHabit;
        });

        if (changed.length === 0) return [];

        const nextOverall = computeOverallLevel(nextHabits.filter((h) => !h.archived)).level;
        const queued: CelebrationPayload[] = [];
        for (const d of deltas) {
          const habitEvents = buildCelebrationsForDelta(
            d.habit,
            d.prevDays,
            d.newDays,
            prevOverall,
            prevOverall
          );
          queued.push(...habitEvents);
        }
        if (nextOverall > prevOverall && deltas.length > 0) {
          const last = deltas[deltas.length - 1];
          const overallEvents = buildCelebrationsForDelta(
            last.habit,
            last.prevDays,
            last.newDays,
            prevOverall,
            nextOverall
          ).filter((c) => c.kind === 'overall');
          queued.push(...overallEvents);
        }

        set((state) => ({
          habits: nextHabits,
          celebrationQueue:
            queued.length > 0
              ? [...state.celebrationQueue, ...queued]
              : state.celebrationQueue,
        }));
        return changed;
      },

      advanceDemoDay: (id, todayOverride) => {
        const key = get().demoMode ? 'demoHabits' : 'habits';
        const list = get()[key];
        const existing = list.find((h) => h.id === id);
        if (!existing || existing.archived) {
          return { didLevelUp: false, didUnlockSSJ: false, updated: null };
        }

        const nowMs = Date.now();
        const prevStart =
          typeof existing.startedAtMs === 'number' && existing.startedAtMs > 0
            ? existing.startedAtMs
            : nowMs - existing.days * MS_PER_DAY;
        const nextStart = prevStart - MS_PER_DAY;
        const newDays = getCompletedDaysFromElapsed(nowMs - nextStart);
        const prevDays = existing.days;
        const prevOverall = computeOverallLevel(list.filter((h) => !h.archived)).level;
        const nextChecked = mergeCheckedDates(
          existing.checkedDates,
          buildCleanDateList(nextStart, nowMs)
        );
        if (todayOverride && !nextChecked.includes(todayOverride)) {
          nextChecked.push(todayOverride);
        }

        let updated: Habit | null = null;
        const nextList = list.map((h) => {
          if (h.id !== id) return h;
          updated = {
            ...h,
            startedAtMs: nextStart,
            days: newDays,
            bestDays: Math.max(h.bestDays, newDays),
            checkedDates: nextChecked,
            lastSimulatedDate: new Date(nowMs).toISOString(),
            updatedAtMs: nowMs,
          };
          return updated;
        });

        const nextOverall = computeOverallLevel(nextList.filter((h) => !h.archived)).level;
        const queued = buildCelebrationsForDelta(
          existing,
          prevDays,
          newDays,
          prevOverall,
          nextOverall
        );

        set((state) => ({
          [key]: nextList,
          celebrationQueue:
            queued.length > 0
              ? [...state.celebrationQueue, ...queued]
              : state.celebrationQueue,
        } as Partial<TimoraState>));

        return {
          didLevelUp: queued.length > 0,
          didUnlockSSJ: queued.some((q) => q.kind === 'habit' && q.isSuperSaiyanUnlock),
          updated,
        };
      },

      recordFall: (id, reason, xpPenalty, elapsedMs, nowMs = Date.now()) => {
        const key = get().demoMode ? 'demoHabits' : 'habits';
        const list = get()[key];
        const existing = list.find((h) => h.id === id);
        if (!existing) return null;
        const cleanReason = reason.trim().slice(0, 240) || 'Relapsed';
        const safePenalty = Number.isFinite(xpPenalty) ? Math.max(0, Math.floor(xpPenalty)) : 0;
        const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, Math.floor(elapsedMs)) : 0;
        const streakDaysBefore = getCompletedDaysFromElapsed(safeElapsed);
        const todayISO = format(new Date(nowMs), 'yyyy-MM-dd');
        const entry: FallLogEntry = {
          id: `fall-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          atMs: nowMs,
          dateISO: todayISO,
          streakDaysBefore,
          streakDurationMs: safeElapsed,
          reason: cleanReason,
          xpPenalty: safePenalty,
        };

        let updated: Habit | null = null;
        set((state) => {
          const nextPrevBest = { ...state.prevBestBeforeToday };
          delete nextPrevBest[id];
          return {
            [key]: state[key].map((h) => {
              if (h.id !== id) return h;
              updated = {
                ...h,
                days: 0,
                startedAtMs: nowMs,
                slips: h.slips + 1,
                checkedDates: h.checkedDates.filter((d) => d !== todayISO),
                fallLogs: [entry, ...(Array.isArray(h.fallLogs) ? h.fallLogs : [])].slice(0, 100),
                updatedAtMs: nowMs,
              };
              return updated;
            }),
            prevBestBeforeToday: nextPrevBest,
            lastSlipHabitTitle: `${existing.title} (−${safePenalty} XP)`,
          } as Partial<TimoraState>;
        });
        return updated;
      },

      boostTop5DemoDay: () => {
        const key = get().demoMode ? 'demoHabits' : 'habits';
        const current = get()[key];
        const active = current.filter((h) => !h.archived);
        if (active.length === 0) return [];
        const nowMs = Date.now();
        const prevOverall = computeOverallLevel(active).level;
        const top5Ids = new Set(
          [...active]
            .sort((a, b) => b.days - a.days || b.bestDays - a.bestDays)
            .slice(0, 5)
            .map((h) => h.id)
        );
        const changed: Habit[] = [];
        const nextList = current.map((h) => {
          if (!top5Ids.has(h.id)) return h;
          const prevStart =
            typeof h.startedAtMs === 'number' && h.startedAtMs > 0
              ? h.startedAtMs
              : nowMs - h.days * MS_PER_DAY;
          const nextStart = prevStart - MS_PER_DAY;
          const newDays = getCompletedDaysFromElapsed(nowMs - nextStart);
          const updatedHabit: Habit = {
            ...h,
            startedAtMs: nextStart,
            days: newDays,
            bestDays: Math.max(h.bestDays, newDays),
            checkedDates: mergeCheckedDates(h.checkedDates, buildCleanDateList(nextStart, nowMs)),
            updatedAtMs: nowMs,
          };
          changed.push(updatedHabit);
          return updatedHabit;
        });
        const nextOverall = computeOverallLevel(nextList.filter((h) => !h.archived)).level;
        const queued =
          changed.length > 0
            ? buildCelebrationsForDelta(
                changed[0],
                Math.max(0, changed[0].days - 1),
                changed[0].days,
                prevOverall,
                nextOverall
              ).filter((c) => c.kind === 'overall')
            : [];

        set((state) => ({
          [key]: nextList,
          celebrationQueue:
            queued.length > 0
              ? [...state.celebrationQueue, ...queued]
              : state.celebrationQueue,
        } as Partial<TimoraState>));
        return changed;
      },

      recordSlipReset: (id, todayOverride) => {
        const existing = get().habits.find((h) => h.id === id);
        if (!existing) return null;
        const today = todayOverride ?? getTodayISO();
        let updated: Habit | null = null;
        set((state) => {
          const nextPrevBest = { ...state.prevBestBeforeToday };
          delete nextPrevBest[id];
          return {
            habits: state.habits.map((h) => {
              if (h.id !== id) return h;
              updated = {
                ...h,
                days: 0,
                slips: h.slips + 1,
                checkedDates: h.checkedDates.filter((d) => d !== today),
                updatedAtMs: Date.now(),
              };
              return updated;
            }),
            prevBestBeforeToday: nextPrevBest,
            lastSlipHabitTitle: existing.title,
          };
        });
        return updated;
      },

      clearAllHabits: () =>
        set((state) => {
          if (state.demoMode) {
            return {
              demoHabits: [],
              filterMode: 'all',
              celebrationQueue: [],
              prevBestBeforeToday: {},
              lastSlipHabitTitle: null,
            } as Partial<TimoraState>;
          }
          return {
            habits: [],
            loadOutHabits: [],
            userProfile: null,
            hasSeenOnboarding: false,
            showOnboardingOverlay: true,
            activeTab: 'today',
            filterMode: 'all',
            celebrationQueue: [],
            prevBestBeforeToday: {},
            lastSlipHabitTitle: null,
          } as Partial<TimoraState>;
        }),
    }),
    {
      name: 'timora-storage-v1',
      partialize: (state) => ({
        habits: state.habits,
        loadOutHabits: state.loadOutHabits,
        loadOutBodyTemplate: state.loadOutBodyTemplate,
        userProfile: state.userProfile,
        hasSeenOnboarding: state.hasSeenOnboarding,
        lastSeenAppVersionCode: state.lastSeenAppVersionCode,
        demoMode: false,
        reminderEnabled: state.reminderEnabled,
        reminderTime: state.reminderTime,
        prevBestBeforeToday: state.prevBestBeforeToday,
        spentXp: state.spentXp,
        unlockedShopIds: state.unlockedShopIds,
        equippedCardId: state.equippedCardId,
        equippedTitleId: state.equippedTitleId,
        pinnedAchievementId: state.pinnedAchievementId,
        unlockedAchievementIds: state.unlockedAchievementIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Strip legacy pre-filled sample habits & migrate existing habits to live timer schema!
        const nowMs = Date.now();
        state.habits = (state.habits || [])
          .filter((h) => !h.id.startsWith('seed-'))
          .map((h) => migrateHabit(h, nowMs));
        if (!Array.isArray(state.demoHabits)) {
          state.demoHabits = [];
        }
        state.loadOutHabits = sanitizeLoadOutHabits(state.loadOutHabits);
        if (!VALID_LOAD_OUT_TEMPLATES.has(state.loadOutBodyTemplate)) {
          state.loadOutBodyTemplate = 'classic';
        }
        state.demoLoadOutHabits = [];
        state.demoMode = false;
        if (!Array.isArray(state.celebrationQueue)) {
          state.celebrationQueue = [];
        }
        if (!state.prevBestBeforeToday || typeof state.prevBestBeforeToday !== 'object') {
          state.prevBestBeforeToday = {};
        }
        if (typeof state.spentXp !== 'number' || !Number.isFinite(state.spentXp) || state.spentXp < 0) {
          state.spentXp = 0;
        }
        if (!Array.isArray(state.unlockedShopIds) || state.unlockedShopIds.length === 0) {
          state.unlockedShopIds = getDefaultUnlockedShopIds();
        } else {
          const merged = new Set([...getDefaultUnlockedShopIds(), ...state.unlockedShopIds]);
          state.unlockedShopIds = Array.from(merged);
        }
        if (!state.equippedCardId || !state.unlockedShopIds.includes(state.equippedCardId)) {
          state.equippedCardId = DEFAULT_CARD_ID;
        }
        if (!state.equippedTitleId || !state.unlockedShopIds.includes(state.equippedTitleId)) {
          state.equippedTitleId = DEFAULT_TITLE_ID;
        }
        if (typeof state.pinnedAchievementId !== 'string') {
          state.pinnedAchievementId = null;
        }
        if (!Array.isArray(state.unlockedAchievementIds)) {
          state.unlockedAchievementIds = [];
        }
        if (state.userProfile) {
          const a = state.userProfile.age;
          if (typeof a !== 'number' || !Number.isFinite(a) || a < MIN_USER_AGE || a > 99) {
            state.userProfile = { ...state.userProfile, age: null };
          }
        }
        // Show full onboarding ONLY on first launch or when profile is missing (never force on app update).
        const isFirstOpen = !state.hasSeenOnboarding;
        const isMissingProfile =
          !state.userProfile ||
          (state.userProfile.name === 'Champion' && !state.userProfile.biggestHabit);
        state.showOnboardingOverlay = isFirstOpen || isMissingProfile;
      },
    }
  )
);
