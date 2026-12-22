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
import { MIN_USER_AGE } from '../config/legal';
import { computeOverallLevel, MAX_OVERALL_LEVEL } from '../config/overallLevels';
import { getPastelColor } from '../config/colors';
import type {
  ActiveTab,
  CelebrationPayload,
  FilterMode,
  Habit,
  HabitIconId,
} from '../types';

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

function daysAgoISO(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return format(d, 'yyyy-MM-dd');
}

function buildRecentDates(count: number, includeToday: boolean): string[] {
  const cap = Math.min(count, 60);
  const dates: string[] = [];
  const startOffset = includeToday ? 0 : 1;
  for (let i = startOffset; i < startOffset + cap; i++) {
    dates.push(daysAgoISO(i));
  }
  return dates;
}

function buildSeedHabits(): Habit[] {
  return [
    {
      id: 'seed-doomscroll',
      title: 'No Doomscrolling',
      note: 'First 30 minutes of the morning stay phone-free.',
      icon: 'smartphone-off',
      colorId: 'butter-yellow',
      days: 7,
      checkedDates: buildRecentDates(7, true),
      slips: 0,
      bestDays: 7,
      createdAt: daysAgoISO(7),
    },
    {
      id: 'seed-sugar',
      title: 'No Added Sugar',
      note: 'Swap sweet drinks for chilled lime water.',
      icon: 'candy-off',
      colorId: 'sky-breeze',
      days: 5,
      checkedDates: buildRecentDates(5, false),
      slips: 1,
      bestDays: 5,
      createdAt: daysAgoISO(6),
    },
    {
      id: 'seed-reels',
      title: 'No Late-Night Reels',
      note: 'Charging dock stays outside the bedroom after 11 PM.',
      icon: 'moon',
      colorId: 'coral-blush',
      days: 10,
      checkedDates: buildRecentDates(10, true),
      slips: 0,
      bestDays: 10,
      createdAt: daysAgoISO(10),
    },
    {
      id: 'seed-junk',
      title: 'No Junk Food',
      note: 'Real home meals over late-night delivery apps.',
      icon: 'pizza',
      colorId: 'lavender-silk',
      days: 15,
      checkedDates: buildRecentDates(15, true),
      slips: 0,
      bestDays: 15,
      createdAt: daysAgoISO(15),
    },
    {
      id: 'seed-snooze',
      title: 'No Snooze Button',
      note: 'One alarm, straight up — almost Super Saiyan!',
      icon: 'alarm-clock',
      colorId: 'apricot-milk',
      days: 49,
      checkedDates: buildRecentDates(49, false),
      slips: 0,
      bestDays: 49,
      createdAt: daysAgoISO(50),
    },
    {
      id: 'seed-smoking',
      title: 'No Smoking',
      note: 'Every craving fades in 5 deep breaths.',
      icon: 'cigarette-off',
      colorId: 'mint-pop',
      days: 0,
      checkedDates: [],
      slips: 0,
      bestDays: 0,
      createdAt: getTodayISO(),
    },
  ];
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

  // 1. Habit milestone celebration (never overwritten by overall evolution!)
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

  // 2. Evolution celebration: compare actual evolution stage numbers (fixes duplicate Stage 10 at Lv 100!)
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
  }

  // 3. Distinct Level 100 Max Legend celebration!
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
      saiyanForm: 'rose',
    });
  }

  return queue;
}

interface TimoraState {
  habits: Habit[];
  userProfile: UserProfile | null;
  hasSeenOnboarding: boolean;
  showOnboardingOverlay: boolean;
  hasChosenGuest: boolean;
  activeTab: ActiveTab;
  filterMode: FilterMode;
  demoMode: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  celebrationQueue: CelebrationPayload[];
  lastSlipHabitTitle: string | null;
  prevBestBeforeToday: Record<string, PrevBestEntry>;

  completeOnboarding: () => void;
  saveUserProfile: (profile: UserProfile) => void;
  setGender: (gender: CharacterGender) => void;
  replayOnboarding: () => void;
  setChosenGuest: () => void;
  replaceHabitsFromCloud: (habits: Habit[]) => void;
  applyCloudMeta: (meta: {
    userProfile?: UserProfile | null;
    reminderEnabled?: boolean;
    reminderTime?: string;
  }) => void;
  resetLocalAccountSession: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setFilterMode: (mode: FilterMode) => void;
  setDemoMode: (enabled: boolean) => void;
  setReminder: (enabled: boolean, time?: string) => void;
  toggleArchiveHabit: (id: string) => Habit | null;
  clearCelebration: () => void;
  clearSlipToast: () => void;

  addHabit: (input: {
    title: string;
    note: string;
    icon: HabitIconId;
    colorId: string;
  }) => Habit | null;
  updateHabit: (
    id: string,
    patch: Partial<Pick<Habit, 'title' | 'note' | 'icon' | 'colorId'>>
  ) => Habit | null;
  deleteHabit: (id: string) => void;

  toggleTodayCheckIn: (
    id: string,
    todayOverride?: string
  ) => { didLevelUp: boolean; didUnlockSSJ: boolean; updated: Habit | null };
  advanceDemoDay: (
    id: string,
    todayOverride?: string
  ) => { didLevelUp: boolean; didUnlockSSJ: boolean; updated: Habit | null };
  boostTop5DemoDay: (todayOverride?: string) => Habit[];
  recordSlipReset: (id: string, todayOverride?: string) => Habit | null;
  resetToSamples: () => Habit[];
  clearAllHabits: () => void;
}

export const useTimoraStore = create<TimoraState>()(
  persist(
    (set, get) => ({
      // Clean production defaults (AUD-010 & AUD-009):
      habits: [],
      userProfile: null,
      hasSeenOnboarding: false,
      showOnboardingOverlay: true,
      hasChosenGuest: false,
      activeTab: 'today',
      filterMode: 'all',
      demoMode: false,
      reminderEnabled: false,
      reminderTime: '20:30',
      celebrationQueue: [],
      lastSlipHabitTitle: null,
      prevBestBeforeToday: {},

      completeOnboarding: () =>
        set({ hasSeenOnboarding: true, showOnboardingOverlay: false }),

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
            const existing = state.habits[existingIdx];
            const rest = state.habits.filter((_, idx) => idx !== existingIdx);
            return {
              userProfile: nextProfile,
              habits: [existing, ...rest],
            };
          }
          const newHabit: Habit = {
            id: `habit-focus-${Date.now()}`,
            title: formattedTitle.slice(0, 40),
            note: 'My #1 habit to break first.',
            icon: 'flame',
            colorId: nextProfile.gender === 'girl' ? 'sakura' : 'sky-breeze',
            days: 0,
            checkedDates: [],
            slips: 0,
            bestDays: 0,
            createdAt: getTodayISO(),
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

      setChosenGuest: () => set({ hasChosenGuest: true }),

      replaceHabitsFromCloud: (cloudHabits) =>
        set({ habits: cloudHabits, filterMode: 'all' }),

      applyCloudMeta: (meta) =>
        set((state) => ({
          userProfile: meta.userProfile !== undefined && meta.userProfile !== null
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
        })),

      resetLocalAccountSession: () =>
        set({
          habits: [],
          userProfile: null,
          filterMode: 'all',
          activeTab: 'today',
          reminderEnabled: false,
          celebrationQueue: [],
          lastSlipHabitTitle: null,
          prevBestBeforeToday: {},
          hasChosenGuest: false,
        }),

      setActiveTab: (tab) => set({ activeTab: tab }),

      setFilterMode: (mode) => set({ filterMode: mode }),

      setDemoMode: (enabled) => set({ demoMode: enabled }),

      setReminder: (enabled, time) =>
        set((state) => ({
          reminderEnabled: enabled,
          reminderTime: time ?? state.reminderTime,
        })),

      toggleArchiveHabit: (id) => {
        let updated: Habit | null = null;
        set((state) => ({
          habits: state.habits.map((h) => {
            if (h.id !== id) return h;
            updated = { ...h, archived: !h.archived };
            return updated;
          }),
        }));
        return updated;
      },

      clearCelebration: () =>
        set((state) => ({
          celebrationQueue: state.celebrationQueue.slice(1),
        })),

      clearSlipToast: () => set({ lastSlipHabitTitle: null }),

      addHabit: ({ title, note, icon, colorId }) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) return null;
        const habit: Habit = {
          id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanTitle,
          note: note.trim(),
          icon,
          colorId,
          days: 0,
          checkedDates: [],
          slips: 0,
          bestDays: 0,
          createdAt: getTodayISO(),
        };
        set((state) => ({ habits: [habit, ...state.habits] }));
        return habit;
      },

      updateHabit: (id, patch) => {
        let updated: Habit | null = null;
        set((state) => ({
          habits: state.habits.map((h) => {
            if (h.id !== id) return h;
            updated = { ...h, ...patch };
            return updated;
          }),
        }));
        return updated;
      },

      deleteHabit: (id) =>
        set((state) => {
          const nextPrevBest = { ...state.prevBestBeforeToday };
          delete nextPrevBest[id];
          return {
            habits: state.habits.filter((h) => h.id !== id),
            prevBestBeforeToday: nextPrevBest,
          };
        }),

      toggleTodayCheckIn: (id, todayOverride) => {
        const today = todayOverride ?? getTodayISO();
        const existing = get().habits.find((h) => h.id === id);
        if (!existing || existing.archived) {
          return { didLevelUp: false, didUnlockSSJ: false, updated: null };
        }

        const alreadyChecked = existing.checkedDates.includes(today);
        if (alreadyChecked) {
          const nextDays = Math.max(0, existing.days - 1);
          const savedBest = get().prevBestBeforeToday[id];
          const restoredBest =
            savedBest && savedBest.date === today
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
                  checkedDates: h.checkedDates.filter((d) => d !== today),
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
            checkedDates: [...h.checkedDates, today],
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
            [id]: { date: today, bestDays: existing.bestDays },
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

      advanceDemoDay: (id, todayOverride) => {
        const existing = get().habits.find((h) => h.id === id);
        if (!existing || existing.archived) {
          return { didLevelUp: false, didUnlockSSJ: false, updated: null };
        }

        const today = todayOverride ?? getTodayISO();
        const prevDays = existing.days;
        const newDays = prevDays + 1;
        const prevOverall = computeOverallLevel(get().habits.filter((h) => !h.archived)).level;
        const nextChecked = existing.checkedDates.includes(today)
          ? existing.checkedDates
          : [...existing.checkedDates, today];

        let updated: Habit | null = null;
        const nextHabits = get().habits.map((h) => {
          if (h.id !== id) return h;
          updated = {
            ...h,
            days: newDays,
            bestDays: Math.max(h.bestDays, newDays),
            checkedDates: nextChecked,
            lastSimulatedDate: new Date().toISOString(),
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

      boostTop5DemoDay: (todayOverride) => {
        const current = get().habits;
        const active = current.filter((h) => !h.archived);
        if (active.length === 0) return [];
        const prevOverall = computeOverallLevel(active).level;
        const top5Ids = new Set(
          [...active]
            .sort((a, b) => b.days - a.days || b.bestDays - a.bestDays)
            .slice(0, 5)
            .map((h) => h.id)
        );
        const today = todayOverride ?? getTodayISO();
        const changed: Habit[] = [];
        const nextHabits = current.map((h) => {
          if (!top5Ids.has(h.id)) return h;
          const updatedHabit: Habit = {
            ...h,
            days: h.days + 1,
            bestDays: Math.max(h.bestDays, h.days + 1),
            checkedDates: h.checkedDates.includes(today)
              ? h.checkedDates
              : [...h.checkedDates, today],
          };
          changed.push(updatedHabit);
          return updatedHabit;
        });
        const nextOverall = computeOverallLevel(nextHabits.filter((h) => !h.archived)).level;
        const queued = buildCelebrationsForDelta(
          changed[0],
          changed[0].days - 1,
          changed[0].days,
          prevOverall,
          nextOverall
        ).filter((c) => c.kind === 'overall');

        set((state) => ({
          habits: nextHabits,
          celebrationQueue:
            queued.length > 0
              ? [...state.celebrationQueue, ...queued]
              : state.celebrationQueue,
        }));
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
              };
              return updated;
            }),
            prevBestBeforeToday: nextPrevBest,
            lastSlipHabitTitle: existing.title,
          };
        });
        return updated;
      },

      resetToSamples: () => {
        const samples = buildSeedHabits();
        set({
          habits: samples,
          filterMode: 'all',
          celebrationQueue: [],
          prevBestBeforeToday: {},
        });
        return samples;
      },

      clearAllHabits: () =>
        set({
          habits: [],
          filterMode: 'all',
          celebrationQueue: [],
          prevBestBeforeToday: {},
        }),
    }),
    {
      name: 'timora-storage-v1',
      partialize: (state) => ({
        habits: state.habits,
        userProfile: state.userProfile,
        hasSeenOnboarding: state.hasSeenOnboarding,
        hasChosenGuest: state.hasChosenGuest,
        demoMode: state.demoMode,
        reminderEnabled: state.reminderEnabled,
        reminderTime: state.reminderTime,
        prevBestBeforeToday: state.prevBestBeforeToday,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.showOnboardingOverlay = !state.hasSeenOnboarding;
          if (!Array.isArray(state.celebrationQueue)) {
            state.celebrationQueue = [];
          }
          if (!state.prevBestBeforeToday || typeof state.prevBestBeforeToday !== 'object') {
            state.prevBestBeforeToday = {};
          }
          // Normalize legacy persisted numeric age below 13 safely to null
          if (state.userProfile) {
            const a = state.userProfile.age;
            if (typeof a !== 'number' || !Number.isFinite(a) || a < MIN_USER_AGE || a > 99) {
              state.userProfile = { ...state.userProfile, age: null };
            }
          }
        }
      },
    }
  )
);
