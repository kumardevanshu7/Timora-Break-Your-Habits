import { format } from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  didCrossMilestone,
  getHabitSaiyanForm,
  getLevelInfo,
  SUPER_SAIYAN_DAY,
} from '../config/levels';
import { computeOverallLevel, OVERALL_LEVEL_STAGES } from '../config/overallLevels';
import { getPastelColor } from '../config/colors';
import type {
  ActiveTab,
  CelebrationPayload,
  FilterMode,
  Habit,
  HabitIconId,
  SaiyanForm,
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

const SEED_HABITS: Habit[] = [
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

interface TimoraState {
  habits: Habit[];
  hasSeenOnboarding: boolean;
  showOnboardingOverlay: boolean;
  activeTab: ActiveTab;
  filterMode: FilterMode;
  demoMode: boolean;
  saiyanLogoPreview: boolean;
  previewSaiyanForm: SaiyanForm;
  reminderEnabled: boolean;
  reminderTime: string;
  celebration: CelebrationPayload | null;
  lastSlipHabitTitle: string | null;

  completeOnboarding: () => void;
  replayOnboarding: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setFilterMode: (mode: FilterMode) => void;
  setDemoMode: (enabled: boolean) => void;
  toggleSaiyanLogoPreview: () => void;
  setPreviewSaiyanForm: (form: SaiyanForm, showPopup?: boolean) => void;
  setReminder: (enabled: boolean, time?: string) => void;
  toggleArchiveHabit: (id: string) => void;
  clearCelebration: () => void;
  clearSlipToast: () => void;

  addHabit: (input: {
    title: string;
    note: string;
    icon: HabitIconId;
    colorId: string;
  }) => void;
  updateHabit: (
    id: string,
    patch: Partial<Pick<Habit, 'title' | 'note' | 'icon' | 'colorId'>>
  ) => void;
  deleteHabit: (id: string) => void;

  /** Toggle today's clean check-in for a habit (normal daily tracking). */
  toggleTodayCheckIn: (id: string) => { didLevelUp: boolean; didUnlockSSJ: boolean };
  /** Advance +1 day (used in Demo Mode or inside Habit Detail to test level jumps up to Day 50). */
  advanceDemoDay: (id: string) => { didLevelUp: boolean; didUnlockSSJ: boolean };
  /** Demo helper: adds +1 day to the top 5 habits so the user can test Overall Lv 1 -> 10. */
  boostTop5DemoDay: () => void;
  /** Record a slip and gently reset streak back to 0 (keeps bestDays). */
  recordSlipReset: (id: string) => void;
  /** Reset all data back to starter sample habits. */
  resetToSamples: () => void;
  /** Clear all habits to test empty state. */
  clearAllHabits: () => void;
}

export const useTimoraStore = create<TimoraState>()(
  persist(
    (set, get) => ({
      habits: SEED_HABITS,
      hasSeenOnboarding: false,
      showOnboardingOverlay: true,
      activeTab: 'today',
      filterMode: 'all',
      demoMode: true,
      saiyanLogoPreview: false,
      previewSaiyanForm: 'none',
      reminderEnabled: true,
      reminderTime: '20:30',
      celebration: null,
      lastSlipHabitTitle: null,

      completeOnboarding: () =>
        set({ hasSeenOnboarding: true, showOnboardingOverlay: false }),

      replayOnboarding: () => set({ showOnboardingOverlay: true }),

      setActiveTab: (tab) => set({ activeTab: tab }),

      setFilterMode: (mode) => set({ filterMode: mode }),

      setDemoMode: (enabled) => set({ demoMode: enabled }),

      setReminder: (enabled, time) =>
        set((state) => ({
          reminderEnabled: enabled,
          reminderTime: time ?? state.reminderTime,
        })),

      toggleArchiveHabit: (id) =>
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id ? { ...h, archived: !h.archived } : h
          ),
        })),

      setPreviewSaiyanForm: (form, showPopup = false) =>
        set((state) => ({
          previewSaiyanForm: form,
          saiyanLogoPreview: form !== 'none',
          celebration:
            showPopup && form !== 'none'
              ? {
                  habitId: `form-${form}`,
                  habitTitle: 'Timora Form Showcase',
                  colorHex: form === 'blue' ? '#67E8F9' : form === 'rose' ? '#F9A8D4' : '#FDE047',
                  newDays: form === 'rose' ? 100 : form === 'blue' ? 90 : form === 'ssj3' ? 75 : form === 'ssj2' ? 60 : 50,
                  previousDays: 49,
                  level: getLevelInfo(50),
                  isSuperSaiyanUnlock: true,
                  kind: 'overall',
                  overallLevel: 10,
                  overallTargetDays: 75,
                  saiyanForm: form,
                }
              : state.celebration,
        })),

      toggleSaiyanLogoPreview: () =>
        set((state) => {
          const next = !state.saiyanLogoPreview;
          return {
            saiyanLogoPreview: next,
            previewSaiyanForm: next ? 'ssj1' : 'none',
            celebration: next
              ? {
                  habitId: 'overall-preview',
                  habitTitle: 'Timora Overall Level 10',
                  colorHex: '#FDE047',
                  newDays: 75,
                  previousDays: 60,
                  level: getLevelInfo(50),
                  isSuperSaiyanUnlock: true,
                  kind: 'overall',
                  overallLevel: 10,
                  overallTargetDays: 75,
                  saiyanForm: 'ssj1',
                }
              : state.celebration,
          };
        }),

      clearCelebration: () => set({ celebration: null }),

      clearSlipToast: () => set({ lastSlipHabitTitle: null }),

      addHabit: ({ title, note, icon, colorId }) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) return;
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
      },

      updateHabit: (id, patch) =>
        set((state) => ({
          habits: state.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
        })),

      deleteHabit: (id) =>
        set((state) => ({
          habits: state.habits.filter((h) => h.id !== id),
        })),

      toggleTodayCheckIn: (id) => {
        const today = getTodayISO();
        const existing = get().habits.find((h) => h.id === id);
        if (!existing) return { didLevelUp: false, didUnlockSSJ: false };

        const alreadyChecked = existing.checkedDates.includes(today);
        if (alreadyChecked) {
          // Undo today's check-in
          const nextDays = Math.max(0, existing.days - 1);
          set((state) => ({
            habits: state.habits.map((h) =>
              h.id === id
                ? {
                    ...h,
                    days: nextDays,
                    checkedDates: h.checkedDates.filter((d) => d !== today),
                  }
                : h
            ),
          }));
          return { didLevelUp: false, didUnlockSSJ: false };
        }

        const prevDays = existing.days;
        const newDays = prevDays + 1;
        const didLevelUp = didCrossMilestone(prevDays, newDays);
        const didUnlockSSJ = prevDays < SUPER_SAIYAN_DAY && newDays >= SUPER_SAIYAN_DAY;
        const level = getLevelInfo(newDays);
        const colorHex = getPastelColor(existing.colorId).fill;

        const prevForm = getHabitSaiyanForm(prevDays);
        const newForm = getHabitSaiyanForm(newDays);
        const unlockedNewForm = newForm !== 'none' && newForm !== prevForm;

        const prevOverall = computeOverallLevel(get().habits.filter((h) => !h.archived)).clearedLevel;
        const nextHabits = get().habits.map((h) =>
          h.id === id
            ? {
                ...h,
                days: newDays,
                bestDays: Math.max(h.bestDays, newDays),
                checkedDates: [...h.checkedDates, today],
              }
            : h
        );
        const nextOverall = computeOverallLevel(nextHabits.filter((h) => !h.archived)).clearedLevel;
        const crossedOverall = nextOverall > prevOverall;
        const overallStage = crossedOverall
          ? OVERALL_LEVEL_STAGES[nextOverall - 1]
          : null;

        set((state) => ({
          habits: nextHabits,
          celebration:
            didUnlockSSJ || unlockedNewForm
              ? {
                  habitId: existing.id,
                  habitTitle: existing.title,
                  colorHex: newForm === 'blue' ? '#67E8F9' : newForm === 'rose' ? '#F9A8D4' : '#FDE047',
                  newDays,
                  previousDays: prevDays,
                  level,
                  isSuperSaiyanUnlock: true,
                  kind: 'habit',
                  saiyanForm: newForm,
                }
              : crossedOverall && overallStage
                ? {
                    habitId: existing.id,
                    habitTitle: `5 Habits × ${overallStage.targetDays} Days`,
                    colorHex: overallStage.level === 10 ? '#FDE047' : '#7BC8FF',
                    newDays: overallStage.targetDays,
                    previousDays: overallStage.prevTargetDays,
                    level: getLevelInfo(overallStage.targetDays),
                    isSuperSaiyanUnlock: overallStage.level === 10,
                    kind: 'overall',
                    overallLevel: overallStage.level,
                    overallTargetDays: overallStage.targetDays,
                    saiyanForm: overallStage.level === 10 ? 'ssj1' : 'none',
                  }
                : didLevelUp
                  ? {
                      habitId: existing.id,
                      habitTitle: existing.title,
                      colorHex,
                      newDays,
                      previousDays: prevDays,
                      level,
                      isSuperSaiyanUnlock: false,
                      kind: 'habit',
                    }
                  : state.celebration,
        }));

        return { didLevelUp: didLevelUp || crossedOverall, didUnlockSSJ: didUnlockSSJ || unlockedNewForm };
      },

      advanceDemoDay: (id) => {
        const existing = get().habits.find((h) => h.id === id);
        if (!existing) return { didLevelUp: false, didUnlockSSJ: false };

        const today = getTodayISO();
        const prevDays = existing.days;
        const newDays = prevDays + 1;
        const didLevelUp = didCrossMilestone(prevDays, newDays);
        const didUnlockSSJ = prevDays < SUPER_SAIYAN_DAY && newDays >= SUPER_SAIYAN_DAY;
        const level = getLevelInfo(newDays);
        const colorHex = getPastelColor(existing.colorId).fill;

        // Also stamp today if not already checked so bar feels alive
        const nextChecked = existing.checkedDates.includes(today)
          ? existing.checkedDates
          : [...existing.checkedDates, today];

        const prevForm = getHabitSaiyanForm(prevDays);
        const newForm = getHabitSaiyanForm(newDays);
        const unlockedNewForm = newForm !== 'none' && newForm !== prevForm;

        const prevOverall = computeOverallLevel(get().habits.filter((h) => !h.archived)).clearedLevel;
        const nextHabits = get().habits.map((h) =>
          h.id === id
            ? {
                ...h,
                days: newDays,
                bestDays: Math.max(h.bestDays, newDays),
                checkedDates: nextChecked,
                lastSimulatedDate: new Date().toISOString(),
              }
            : h
        );
        const nextOverall = computeOverallLevel(nextHabits.filter((h) => !h.archived)).clearedLevel;
        const crossedOverall = nextOverall > prevOverall;
        const overallStage = crossedOverall
          ? OVERALL_LEVEL_STAGES[nextOverall - 1]
          : null;

        set((state) => ({
          habits: nextHabits,
          celebration:
            didUnlockSSJ || unlockedNewForm
              ? {
                  habitId: existing.id,
                  habitTitle: existing.title,
                  colorHex: newForm === 'blue' ? '#67E8F9' : newForm === 'rose' ? '#F9A8D4' : '#FDE047',
                  newDays,
                  previousDays: prevDays,
                  level,
                  isSuperSaiyanUnlock: true,
                  kind: 'habit',
                  saiyanForm: newForm,
                }
              : crossedOverall && overallStage
                ? {
                    habitId: existing.id,
                    habitTitle: `5 Habits × ${overallStage.targetDays} Days`,
                    colorHex: overallStage.level === 10 ? '#FDE047' : '#7BC8FF',
                    newDays: overallStage.targetDays,
                    previousDays: overallStage.prevTargetDays,
                    level: getLevelInfo(overallStage.targetDays),
                    isSuperSaiyanUnlock: overallStage.level === 10,
                    kind: 'overall',
                    overallLevel: overallStage.level,
                    overallTargetDays: overallStage.targetDays,
                    saiyanForm: overallStage.level === 10 ? 'ssj1' : 'none',
                  }
                : didLevelUp
                  ? {
                      habitId: existing.id,
                      habitTitle: existing.title,
                      colorHex,
                      newDays,
                      previousDays: prevDays,
                      level,
                      isSuperSaiyanUnlock: false,
                      kind: 'habit',
                    }
                  : state.celebration,
        }));

        return { didLevelUp: didLevelUp || crossedOverall, didUnlockSSJ: didUnlockSSJ || unlockedNewForm };
      },

      boostTop5DemoDay: () => {
        const current = get().habits;
        if (current.length === 0) return;
        const prevOverall = computeOverallLevel(current).clearedLevel;
        const top5Ids = new Set(
          [...current]
            .sort((a, b) => b.days - a.days || b.bestDays - a.bestDays)
            .slice(0, 5)
            .map((h) => h.id)
        );
        const today = getTodayISO();
        const nextHabits = current.map((h) =>
          top5Ids.has(h.id)
            ? {
                ...h,
                days: h.days + 1,
                bestDays: Math.max(h.bestDays, h.days + 1),
                checkedDates: h.checkedDates.includes(today)
                  ? h.checkedDates
                  : [...h.checkedDates, today],
              }
            : h
        );
        const nextOverall = computeOverallLevel(nextHabits).clearedLevel;
        const crossed = nextOverall > prevOverall;
        const stage = crossed ? OVERALL_LEVEL_STAGES[nextOverall - 1] : null;
        set((state) => ({
          habits: nextHabits,
          celebration:
            crossed && stage
              ? {
                  habitId: 'overall-boost',
                  habitTitle: `5 Habits × ${stage.targetDays} Days`,
                  colorHex: stage.level === 10 ? '#FDE047' : '#7BC8FF',
                  newDays: stage.targetDays,
                  previousDays: stage.prevTargetDays,
                  level: getLevelInfo(stage.targetDays),
                  isSuperSaiyanUnlock: stage.level === 10,
                  kind: 'overall',
                  overallLevel: stage.level,
                  overallTargetDays: stage.targetDays,
                }
              : state.celebration,
        }));
      },

      recordSlipReset: (id) => {
        const existing = get().habits.find((h) => h.id === id);
        if (!existing) return;
        const today = getTodayISO();
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id
              ? {
                  ...h,
                  days: 0,
                  slips: h.slips + 1,
                  checkedDates: h.checkedDates.filter((d) => d !== today),
                }
              : h
          ),
          lastSlipHabitTitle: existing.title,
        }));
      },

      resetToSamples: () =>
        set({
          habits: SEED_HABITS,
          filterMode: 'all',
          celebration: null,
        }),

      clearAllHabits: () =>
        set({
          habits: [],
          filterMode: 'all',
          celebration: null,
        }),
    }),
    {
      name: 'timora-storage-v1',
      partialize: (state) => ({
        habits: state.habits,
        hasSeenOnboarding: state.hasSeenOnboarding,
        demoMode: state.demoMode,
        reminderEnabled: state.reminderEnabled,
        reminderTime: state.reminderTime,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.showOnboardingOverlay = !state.hasSeenOnboarding;
        }
      },
    }
  )
);
