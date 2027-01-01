import type { HabitIconId } from '../types';

/**
 * Owner rollout flag for Load Out (General Availability, removes BETA badge).
 * Keep `false` while Load Out is in Public Beta.
 * Flip to `true` when ready to graduate Load Out out of beta.
 */
export const LOAD_OUT_PUBLIC_RELEASE = false;

/**
 * Public Beta rollout flag for Load Out.
 * When `true` while `LOAD_OUT_PUBLIC_RELEASE` is `false`, Load Out is enabled
 * in the main app with the BETA badge and local persistence, separate from Sandbox.
 */
export const LOAD_OUT_PUBLIC_BETA = true;

export const LOAD_OUT_DRAIN_DAYS = 21;
export const LOAD_OUT_FILL_DAYS = 21;
export const LOAD_OUT_TOTAL_DAYS = LOAD_OUT_DRAIN_DAYS + LOAD_OUT_FILL_DAYS; // 42 days

export type LoadOutCategory = 'food' | 'digital' | 'habits';
export type LoadOutPhase = 'drain' | 'cleared' | 'water' | 'pure';

export interface LoadOutPreset {
  id: string;
  label: string;
  category: LoadOutCategory;
  icon: HabitIconId;
  /** Warm liquid tint during the 0–20d drain phase */
  fillTop: string;
  fillBottom: string;
  iconTint: string;
  pillBg: string;
  pillText: string;
}

export interface LoadOutHabit {
  id: string;
  presetId: string;
  title: string;
  category: LoadOutCategory;
  icon: HabitIconId;
  /** Current simulated/clean days (0..42+) for Sandbox items, or cached baseline for real items */
  days: number;
  /** Exact Unix ms timestamp when the clean timer started (used for live 24h progression in real app) */
  startedAtMs?: number;
  /** Incremented whenever a habit is added, Fall resets to Day 0, or Replay Drop is tapped */
  dropAnimNonce: number;
  createdAtMs: number;
}

const MS_PER_DAY = 86_400_000;

/**
 * Returns live clean days for a Load Out habit.
 * Sandbox items always use their manually controlled `days`; real app items advance
 * automatically every 24 hours from `startedAtMs`.
 */
export function getLoadOutDisplayDays(
  item: Pick<LoadOutHabit, 'days' | 'startedAtMs'>,
  nowMs = Date.now(),
  isSandbox = false
): number {
  if (isSandbox) {
    return typeof item.days === 'number' && Number.isFinite(item.days) && item.days >= 0
      ? Math.floor(item.days)
      : 0;
  }
  if (
    typeof item.startedAtMs === 'number' &&
    Number.isFinite(item.startedAtMs) &&
    item.startedAtMs > 0
  ) {
    return Math.max(0, Math.floor(Math.max(0, nowMs - item.startedAtMs) / MS_PER_DAY));
  }
  return typeof item.days === 'number' && Number.isFinite(item.days) && item.days >= 0
    ? Math.floor(item.days)
    : 0;
}

export interface LoadOutPhaseInfo {
  phase: LoadOutPhase;
  safeDays: number;
  /** 0..100 bad habit fill remaining inside the body (head -> feet drain) */
  badFillPct: number;
  /** 0..100 pure water fill rising inside the body (feet -> head fill) */
  waterFillPct: number;
  /** Short badge text for the rounded pill under each body card */
  pillLabel: string;
  /** Friendly status line for the detail sheet */
  statusTitle: string;
  statusSub: string;
  /** Overall 42-day journey progress (0..100) */
  journeyPct: number;
}

export const LOAD_OUT_CATEGORIES: Array<{ id: LoadOutCategory; label: string }> = [
  { id: 'food', label: 'Junk Food' },
  { id: 'digital', label: 'Digital' },
  { id: 'habits', label: 'Habits' },
];

export const LOAD_OUT_PRESETS: LoadOutPreset[] = [
  // Junk Food (8)
  {
    id: 'pizza',
    label: 'Pizza',
    category: 'food',
    icon: 'pizza',
    fillTop: '#FDBA74',
    fillBottom: '#EA580C',
    iconTint: '#7C2D12',
    pillBg: '#FFF7ED',
    pillText: '#9A3412',
  },
  {
    id: 'burger',
    label: 'Burger',
    category: 'food',
    icon: 'junk-food',
    fillTop: '#FCD34D',
    fillBottom: '#D97706',
    iconTint: '#78350F',
    pillBg: '#FFFBEB',
    pillText: '#92400E',
  },
  {
    id: 'soda',
    label: 'Soda',
    category: 'food',
    icon: 'soda',
    fillTop: '#FCA5A5',
    fillBottom: '#DC2626',
    iconTint: '#7F1D1D',
    pillBg: '#FEF2F2',
    pillText: '#991B1B',
  },
  {
    id: 'sugar',
    label: 'Sugar',
    category: 'food',
    icon: 'candy-off',
    fillTop: '#F9A8D4',
    fillBottom: '#DB2777',
    iconTint: '#831843',
    pillBg: '#FDF2F8',
    pillText: '#9D174D',
  },
  {
    id: 'ice-cream',
    label: 'Ice Cream',
    category: 'food',
    icon: 'ice-cream',
    fillTop: '#FDE68A',
    fillBottom: '#EC4899',
    iconTint: '#831843',
    pillBg: '#FFF1F2',
    pillText: '#9F1239',
  },
  {
    id: 'coffee',
    label: 'Coffee',
    category: 'food',
    icon: 'coffee',
    fillTop: '#D6B89C',
    fillBottom: '#7C4A2D',
    iconTint: '#451A03',
    pillBg: '#FAF5F0',
    pillText: '#6B3E26',
  },
  {
    id: 'sweets',
    label: 'Cake / Chips',
    category: 'food',
    icon: 'cookie',
    fillTop: '#FDE68A',
    fillBottom: '#B45309',
    iconTint: '#451A03',
    pillBg: '#FFFBEB',
    pillText: '#92400E',
  },
  {
    id: 'energy-drink',
    label: 'Energy Drink',
    category: 'food',
    icon: 'bottle-off',
    fillTop: '#6EE7B7',
    fillBottom: '#047857',
    iconTint: '#064E3B',
    pillBg: '#ECFDF5',
    pillText: '#065F46',
  },

  // Digital (5)
  {
    id: 'instagram',
    label: 'Instagram',
    category: 'digital',
    icon: 'insta',
    fillTop: '#F0ABFC',
    fillBottom: '#C026D3',
    iconTint: '#701A75',
    pillBg: '#FDF4FF',
    pillText: '#86198F',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    category: 'digital',
    icon: 'youtube',
    fillTop: '#FDA4AF',
    fillBottom: '#E11D48',
    iconTint: '#881337',
    pillBg: '#FFF1F2',
    pillText: '#9F1239',
  },
  {
    id: 'gaming',
    label: 'Gaming',
    category: 'digital',
    icon: 'gamepad-2',
    fillTop: '#C4B5FD',
    fillBottom: '#6D28D9',
    iconTint: '#4C1D95',
    pillBg: '#F5F3FF',
    pillText: '#5B21B6',
  },
  {
    id: 'netflix',
    label: 'Netflix',
    category: 'digital',
    icon: 'netflix',
    fillTop: '#FCA5A5',
    fillBottom: '#991B1B',
    iconTint: '#450A0A',
    pillBg: '#FEF2F2',
    pillText: '#7F1D1D',
  },
  {
    id: 'doomscroll',
    label: 'Doomscroll',
    category: 'digital',
    icon: 'eye-off',
    fillTop: '#A5B4FC',
    fillBottom: '#3730A3',
    iconTint: '#1E1B4B',
    pillBg: '#EEF2FF',
    pillText: '#312E81',
  },

  // Habits (7)
  {
    id: 'smoking',
    label: 'Smoking',
    category: 'habits',
    icon: 'cigarette-off',
    fillTop: '#CBD5E1',
    fillBottom: '#64748B',
    iconTint: '#1E293B',
    pillBg: '#F1F5F9',
    pillText: '#334155',
  },
  {
    id: 'alcohol',
    label: 'Alcohol',
    category: 'habits',
    icon: 'wine-off',
    fillTop: '#D8B4FE',
    fillBottom: '#7E22CE',
    iconTint: '#581C87',
    pillBg: '#FAF5FF',
    pillText: '#6B21A8',
  },
  {
    id: 'late-sleep',
    label: 'Late Sleep',
    category: 'habits',
    icon: 'moon',
    fillTop: '#A5B4FC',
    fillBottom: '#4338CA',
    iconTint: '#312E81',
    pillBg: '#EEF2FF',
    pillText: '#3730A3',
  },
  {
    id: 'phone',
    label: 'Phone',
    category: 'habits',
    icon: 'smartphone-off',
    fillTop: '#99F6E4',
    fillBottom: '#0F766E',
    iconTint: '#134E4A',
    pillBg: '#F0FDFA',
    pillText: '#115E59',
  },
  {
    id: 'procrastination',
    label: 'Procrastination',
    category: 'habits',
    icon: 'alarm-clock',
    fillTop: '#FDBA74',
    fillBottom: '#C2410C',
    iconTint: '#7C2D12',
    pillBg: '#FFF7ED',
    pillText: '#9A3412',
  },
  {
    id: 'overthinking',
    label: 'Overthinking',
    category: 'habits',
    icon: 'brain',
    fillTop: '#DDD6FE',
    fillBottom: '#6D28D9',
    iconTint: '#4C1D95',
    pillBg: '#F5F3FF',
    pillText: '#5B21B6',
  },
  {
    id: 'retention',
    label: 'Retention',
    category: 'habits',
    icon: 'droplets',
    fillTop: '#E2E8F0',
    fillBottom: '#64748B',
    iconTint: '#334155',
    pillBg: '#F8FAFC',
    pillText: '#334155',
  },
];

const FALLBACK_PRESET: LoadOutPreset = {
  id: 'custom',
  label: 'Habit',
  category: 'habits',
  icon: 'sparkles',
  fillTop: '#CBD5E1',
  fillBottom: '#64748B',
  iconTint: '#334155',
  pillBg: '#F1F5F9',
  pillText: '#334155',
};

export function getLoadOutPreset(presetId: string): LoadOutPreset {
  const found = LOAD_OUT_PRESETS.find((p) => p.id === presetId);
  if (!found) {
    console.warn(`[LoadOut] Unknown presetId "${presetId}", using neutral fallback.`);
    return FALLBACK_PRESET;
  }
  return found;
}

export function computeLoadOutPhase(rawDays: number): LoadOutPhaseInfo {
  const safeDays =
    typeof rawDays === 'number' && Number.isFinite(rawDays) && rawDays >= 0
      ? Math.floor(rawDays)
      : 0;

  if (safeDays < LOAD_OUT_DRAIN_DAYS) {
    const badFillPct = Math.round(((LOAD_OUT_DRAIN_DAYS - safeDays) / LOAD_OUT_DRAIN_DAYS) * 100);
    return {
      phase: 'drain',
      safeDays,
      badFillPct,
      waterFillPct: 0,
      pillLabel: `${safeDays}/${LOAD_OUT_DRAIN_DAYS}d`,
      statusTitle: safeDays === 0 ? 'Body Loaded • Start Draining' : `Draining • ${badFillPct}% left`,
      statusSub: `${LOAD_OUT_DRAIN_DAYS - safeDays} clean ${LOAD_OUT_DRAIN_DAYS - safeDays === 1 ? 'day' : 'days'} left until your body is fully empty.`,
      journeyPct: Math.round((safeDays / LOAD_OUT_TOTAL_DAYS) * 100),
    };
  }

  if (safeDays === LOAD_OUT_DRAIN_DAYS) {
    return {
      phase: 'cleared',
      safeDays,
      badFillPct: 0,
      waterFillPct: 0,
      pillLabel: 'Cleared!',
      statusTitle: '21/21 Cleared! Body Empty',
      statusSub: 'Tomorrow, pure universal water begins filling from feet to head.',
      journeyPct: 50,
    };
  }

  if (safeDays < LOAD_OUT_TOTAL_DAYS) {
    const waterDays = safeDays - LOAD_OUT_DRAIN_DAYS;
    const waterFillPct = Math.round((waterDays / LOAD_OUT_FILL_DAYS) * 100);
    return {
      phase: 'water',
      safeDays,
      badFillPct: 0,
      waterFillPct,
      pillLabel: `Water ${waterDays}/${LOAD_OUT_FILL_DAYS}`,
      statusTitle: `Filling Water • ${waterFillPct}%`,
      statusSub: `${LOAD_OUT_TOTAL_DAYS - safeDays} more clean ${LOAD_OUT_TOTAL_DAYS - safeDays === 1 ? 'day' : 'days'} to reach a 100% Pure Body.`,
      journeyPct: Math.round((safeDays / LOAD_OUT_TOTAL_DAYS) * 100),
    };
  }

  return {
    phase: 'pure',
    safeDays,
    badFillPct: 0,
    waterFillPct: 100,
    pillLabel: 'Pure Body',
    statusTitle: 'Pure Body Unlocked!',
    statusSub: `Day ${safeDays} • Your bad habit is gone and replaced with pure good energy.`,
    journeyPct: 100,
  };
}

/** Curated starter showcase items for Admin Demo Sandbox so all 4 phases are visible immediately. */
export function createDemoLoadOutHabits(): LoadOutHabit[] {
  const now = Date.now();
  return [
    {
      id: 'demo-lo-pizza',
      presetId: 'pizza',
      title: 'Pizza',
      category: 'food',
      icon: 'pizza',
      days: 6,
      dropAnimNonce: 1,
      createdAtMs: now - 6 * 86_400_000,
    },
    {
      id: 'demo-lo-soda',
      presetId: 'soda',
      title: 'Soda',
      category: 'food',
      icon: 'soda',
      days: 21,
      dropAnimNonce: 1,
      createdAtMs: now - 21 * 86_400_000,
    },
    {
      id: 'demo-lo-insta',
      presetId: 'instagram',
      title: 'Instagram',
      category: 'digital',
      icon: 'insta',
      days: 33,
      dropAnimNonce: 1,
      createdAtMs: now - 33 * 86_400_000,
    },
    {
      id: 'demo-lo-sugar',
      presetId: 'sugar',
      title: 'Sugar',
      category: 'food',
      icon: 'candy-off',
      days: 42,
      dropAnimNonce: 1,
      createdAtMs: now - 42 * 86_400_000,
    },
  ];
}
