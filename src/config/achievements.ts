import { HABIT_ICONS } from './icons';
import { isNoFapHabit, NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import type { Habit } from '../types';

export type AchievementCategory = 'all' | 'streaks' | 'forms' | 'discipline' | 'grit' | 'xp';

export interface AchievementContext {
  habits: Habit[];
  totalXp: number;
  overallLevel: number;
  fifthHighestDays: number;
  unlockedShopCount: number;
  /** Previously unlocked badge IDs persisted locally so earned badges never re-lock after a Fall */
  savedUnlockedIds?: Iterable<string>;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: Exclude<AchievementCategory, 'all'>;
  accent: string;
  target: number;
  measure: (ctx: AchievementContext) => number;
}

export interface AchievementStatus extends AchievementDef {
  current: number;
  unlocked: boolean;
  progressPct: number;
}

const SOCIAL_ICON_IDS = new Set(
  HABIT_ICONS.filter((i) => i.category === 'social').map((i) => i.id)
);

const FOOD_ICON_IDS = new Set(
  HABIT_ICONS.filter((i) => i.category === 'food').map((i) => i.id)
);

function safeNum(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
}

function maxBestDays(habits: Habit[]): number {
  let max = 0;
  for (const h of habits) {
    max = Math.max(max, safeNum(h.bestDays), safeNum(h.days));
  }
  return max;
}

function maxActiveDays(habits: Habit[]): number {
  let max = 0;
  for (const h of habits) {
    if (!h.archived) max = Math.max(max, safeNum(h.days));
  }
  return max;
}

function sumActiveDays(habits: Habit[]): number {
  return habits.filter((h) => !h.archived).reduce((s, h) => s + safeNum(h.days), 0);
}

function countZeroSlipBest(habits: Habit[], threshold: number): number {
  return habits.some((h) => safeNum(h.slips) === 0 && Math.max(safeNum(h.days), safeNum(h.bestDays)) >= threshold)
    ? 1
    : 0;
}

function countFallLogs(habits: Habit[]): number {
  return habits.reduce((s, h) => {
    if (!Array.isArray(h.fallLogs)) return s;
    return (
      s +
      h.fallLogs.filter((e) => {
        const r = typeof e?.reason === 'string' ? e.reason.trim() : '';
        return r.length > 0 && r.toLowerCase() !== 'relapsed';
      }).length
    );
  }, 0);
}

function maxComebackDays(habits: Habit[]): number {
  let max = 0;
  for (const h of habits) {
    if (safeNum(h.slips) > 0) max = Math.max(max, safeNum(h.days));
  }
  return max;
}

function hasUnlockedRedFlame(habits: Habit[]): number {
  return habits.some(
    (h) =>
      Math.max(safeNum(h.days), safeNum(h.bestDays)) >= NOFAP_STREAK_UNLOCK_DAYS &&
      (h.icon === 'flame' || isNoFapHabit(h))
  )
    ? 1
    : 0;
}

function milestonesReached(habits: Habit[], targetDays: number): number {
  return Math.min(targetDays, maxBestDays(habits));
}

/**
 * 40 live-calculated achievements (5 categories × 8 badges each).
 * Every single badge is computed strictly from real user progress.
 */
export const ACHIEVEMENTS: AchievementDef[] = [
  // --- 1. STREAKS (8) ---
  {
    id: 'first-step',
    title: 'First Step',
    description: 'Create your first habit timer.',
    category: 'streaks',
    accent: '#0EA5E9',
    target: 1,
    measure: (c) => c.habits.filter((h) => !h.archived).length,
  },
  {
    id: 'first-24h',
    title: 'First 24 Hours',
    description: 'Complete Day 1 on any habit.',
    category: 'streaks',
    accent: '#10B981',
    target: 1,
    measure: (c) => maxBestDays(c.habits),
  },
  {
    id: 'spark-ignited',
    title: 'Spark Ignited',
    description: 'Stay clean for 3 days in a row.',
    category: 'streaks',
    accent: '#14B8A6',
    target: 3,
    measure: (c) => maxBestDays(c.habits),
  },
  {
    id: 'week-one',
    title: 'Week One',
    description: 'Clear your very first 7-day bar.',
    category: 'streaks',
    accent: '#3B82F6',
    target: 7,
    measure: (c) => maxBestDays(c.habits),
  },
  {
    id: 'two-weeks',
    title: 'Momentum',
    description: 'Reach 14 days on any active habit.',
    category: 'streaks',
    accent: '#6366F1',
    target: 14,
    measure: (c) => maxBestDays(c.habits.filter((h) => !h.archived)),
  },
  {
    id: 'habit-builder',
    title: 'Habit Builder',
    description: 'Hit 21 days — new wiring unlocked.',
    category: 'streaks',
    accent: '#8B5CF6',
    target: 21,
    measure: (c) => maxBestDays(c.habits),
  },
  {
    id: 'month-clean',
    title: 'One Month Clean',
    description: 'Stay clean for 30 full days.',
    category: 'streaks',
    accent: '#EC4899',
    target: 30,
    measure: (c) => maxBestDays(c.habits),
  },
  {
    id: 'year-legend',
    title: 'Year Legend',
    description: 'Conquer an entire 365-day year.',
    category: 'streaks',
    accent: '#F59E0B',
    target: 365,
    measure: (c) => maxBestDays(c.habits),
  },

  // --- 2. FORMS & MILESTONES (8) ---
  {
    id: 'lv1-9d',
    title: 'Day 9 Breaker',
    description: 'Pass the Level 1 (9-day) mark.',
    category: 'forms',
    accent: '#F97316',
    target: 9,
    measure: (c) => milestonesReached(c.habits, 9),
  },
  {
    id: 'lv2-11d',
    title: 'Double Digits+',
    description: 'Pass the Level 2 (11-day) mark.',
    category: 'forms',
    accent: '#0EA5E9',
    target: 11,
    measure: (c) => milestonesReached(c.habits, 11),
  },
  {
    id: 'lv3-17d',
    title: 'Unshaken',
    description: 'Pass the Level 3 (17-day) mark.',
    category: 'forms',
    accent: '#10B981',
    target: 17,
    measure: (c) => milestonesReached(c.habits, 17),
  },
  {
    id: 'lv5-37d',
    title: 'Steel Mind',
    description: 'Pass the Level 5 (37-day) mark.',
    category: 'forms',
    accent: '#6366F1',
    target: 37,
    measure: (c) => milestonesReached(c.habits, 37),
  },
  {
    id: 'ssj1-50d',
    title: 'Golden Aura',
    description: 'Reach Day 50 — SSJ 1 unlocked.',
    category: 'forms',
    accent: '#EAB308',
    target: 50,
    measure: (c) => milestonesReached(c.habits, 50),
  },
  {
    id: 'ssj2-70d',
    title: 'Volt Surge',
    description: 'Reach Day 70 — SSJ 2 unlocked.',
    category: 'forms',
    accent: '#F59E0B',
    target: 70,
    measure: (c) => milestonesReached(c.habits, 70),
  },
  {
    id: 'ssj3-90d',
    title: 'Limitless',
    description: 'Reach Day 90 — SSJ 3 unlocked.',
    category: 'forms',
    accent: '#D97706',
    target: 90,
    measure: (c) => milestonesReached(c.habits, 90),
  },
  {
    id: 'rose-150d',
    title: 'Crimson Ascended',
    description: 'Reach Day 150 — Rosé form unlocked.',
    category: 'forms',
    accent: '#F43F5E',
    target: 150,
    measure: (c) => milestonesReached(c.habits, 150),
  },

  // --- 3. DISCIPLINE (8) ---
  {
    id: 'triple-focus',
    title: 'Triple Focus',
    description: 'Track 3 active habits at once.',
    category: 'discipline',
    accent: '#0EA5E9',
    target: 3,
    measure: (c) => c.habits.filter((h) => !h.archived).length,
  },
  {
    id: 'five-pillars',
    title: 'Five Pillars',
    description: 'Track 5 active habits simultaneously.',
    category: 'discipline',
    accent: '#6366F1',
    target: 5,
    measure: (c) => c.habits.filter((h) => !h.archived).length,
  },
  {
    id: 'balanced-five',
    title: 'Balanced Five',
    description: 'Bring your 5th-highest habit to Day 7.',
    category: 'discipline',
    accent: '#10B981',
    target: 7,
    measure: (c) => c.fifthHighestDays,
  },
  {
    id: 'red-flame',
    title: 'Red Flame Ignited',
    description: 'Unlock the crimson flame at Day 9.',
    category: 'discipline',
    accent: '#EF4444',
    target: 1,
    measure: (c) => hasUnlockedRedFlame(c.habits),
  },
  {
    id: 'century-total',
    title: '100 Clean Days',
    description: 'Combine 100 clean days across habits.',
    category: 'discipline',
    accent: '#14B8A6',
    target: 100,
    measure: (c) => sumActiveDays(c.habits),
  },
  {
    id: 'three-hundred',
    title: '300 Clean Days',
    description: 'Combine 300 clean days across habits.',
    category: 'discipline',
    accent: '#8B5CF6',
    target: 300,
    measure: (c) => sumActiveDays(c.habits),
  },
  {
    id: 'thousand-total',
    title: '1,000 Clean Days',
    description: 'Combine 1,000 clean days across habits.',
    category: 'discipline',
    accent: '#F59E0B',
    target: 1000,
    measure: (c) => sumActiveDays(c.habits),
  },
  {
    id: 'twin-weeks',
    title: 'Twin Weeks',
    description: 'Hold 2+ active habits at Day 7+.',
    category: 'discipline',
    accent: '#3B82F6',
    target: 2,
    measure: (c) => c.habits.filter((h) => !h.archived && h.days >= 7).length,
  },

  // --- 4. GRIT & COMEBACK (8) ---
  {
    id: 'honest-log',
    title: 'Brutal Honesty',
    description: 'Write a reason in your Fall log.',
    category: 'grit',
    accent: '#F97316',
    target: 1,
    measure: (c) => countFallLogs(c.habits),
  },
  {
    id: 'comeback-kid',
    title: 'Comeback Kid',
    description: 'Climb back to Day 3 after a slip.',
    category: 'grit',
    accent: '#10B981',
    target: 3,
    measure: (c) => maxComebackDays(c.habits),
  },
  {
    id: 'phoenix-rise',
    title: 'Phoenix Rise',
    description: 'Surpass Day 7 after a previous slip.',
    category: 'grit',
    accent: '#EF4444',
    target: 7,
    measure: (c) => maxComebackDays(c.habits),
  },
  {
    id: 'zero-fall-week',
    title: 'Clean Week',
    description: 'Hit Day 7 on a habit with zero slips.',
    category: 'grit',
    accent: '#0EA5E9',
    target: 1,
    measure: (c) => countZeroSlipBest(c.habits, 7),
  },
  {
    id: 'unbreakable-30',
    title: 'Unbreakable',
    description: 'Hit Day 30 on a habit with zero slips.',
    category: 'grit',
    accent: '#EC4899',
    target: 1,
    measure: (c) => countZeroSlipBest(c.habits, 30),
  },
  {
    id: 'clean-slate',
    title: 'Tidy Archive',
    description: 'Safely archive at least 1 habit.',
    category: 'grit',
    accent: '#64748B',
    target: 1,
    measure: (c) => c.habits.filter((h) => h.archived).length,
  },
  {
    id: 'scroll-breaker',
    title: 'Scroll Breaker',
    description: 'Track a social or streaming habit.',
    category: 'grit',
    accent: '#8B5CF6',
    target: 1,
    measure: (c) =>
      c.habits.filter(
        (h) => SOCIAL_ICON_IDS.has(h.icon) || h.icon === 'smartphone-off' || h.icon === 'tv'
      ).length,
  },
  {
    id: 'clean-fuel',
    title: 'Clean Fuel',
    description: 'Track a food, sugar, or drink habit.',
    category: 'grit',
    accent: '#F59E0B',
    target: 1,
    measure: (c) => c.habits.filter((h) => FOOD_ICON_IDS.has(h.icon)).length,
  },

  // --- 5. XP, EVOLUTION & SHOP (8) ---
  {
    id: 'xp-250',
    title: 'XP Spark',
    description: 'Earn 250 total lifetime XP.',
    category: 'xp',
    accent: '#0EA5E9',
    target: 250,
    measure: (c) => c.totalXp,
  },
  {
    id: 'xp-1000',
    title: 'XP Climber',
    description: 'Earn 1,000 total lifetime XP.',
    category: 'xp',
    accent: '#6366F1',
    target: 1000,
    measure: (c) => c.totalXp,
  },
  {
    id: 'xp-3000',
    title: 'XP Titan',
    description: 'Earn 3,000 total lifetime XP.',
    category: 'xp',
    accent: '#F59E0B',
    target: 3000,
    measure: (c) => c.totalXp,
  },
  {
    id: 'lv-10',
    title: 'Stage 2 Evolved',
    description: 'Reach Overall Level 10.',
    category: 'xp',
    accent: '#10B981',
    target: 10,
    measure: (c) => c.overallLevel,
  },
  {
    id: 'lv-30',
    title: 'Stage 4 Evolved',
    description: 'Reach Overall Level 30.',
    category: 'xp',
    accent: '#14B8A6',
    target: 30,
    measure: (c) => c.overallLevel,
  },
  {
    id: 'lv-50',
    title: 'Young Adult Form',
    description: 'Reach Overall Level 50.',
    category: 'xp',
    accent: '#EAB308',
    target: 50,
    measure: (c) => c.overallLevel,
  },
  {
    id: 'collector-1',
    title: 'First Collectible',
    description: 'Unlock 1 card or title in XP Shop.',
    category: 'xp',
    accent: '#F97316',
    target: 1,
    measure: (c) => c.unlockedShopCount,
  },
  {
    id: 'collector-3',
    title: 'Curator',
    description: 'Unlock 3 cosmetics in XP Shop.',
    category: 'xp',
    accent: '#EC4899',
    target: 3,
    measure: (c) => c.unlockedShopCount,
  },
];

export function evaluateAchievements(ctx: AchievementContext): {
  items: AchievementStatus[];
  unlockedCount: number;
  totalCount: number;
  longestActiveDays: number;
} {
  const savedSet = new Set(ctx.savedUnlockedIds ?? []);
  const items: AchievementStatus[] = ACHIEVEMENTS.map((def) => {
    const measured = def.measure(ctx);
    const raw = Number.isFinite(measured) ? Math.max(0, Math.floor(measured)) : 0;
    const unlocked = savedSet.has(def.id) || raw >= def.target;
    const progressPct = unlocked
      ? 100
      : Math.min(100, Math.round((raw / Math.max(1, def.target)) * 100));
    return {
      ...def,
      current: unlocked ? def.target : Math.min(def.target, raw),
      unlocked,
      progressPct,
    };
  });
  return {
    items,
    unlockedCount: items.filter((i) => i.unlocked).length,
    totalCount: items.length,
    longestActiveDays: maxActiveDays(ctx.habits),
  };
}

export const ACHIEVEMENT_CATEGORIES: Array<{ id: AchievementCategory; label: string }> = [
  { id: 'all', label: `All (${ACHIEVEMENTS.length})` },
  { id: 'streaks', label: 'Streaks' },
  { id: 'forms', label: 'Forms' },
  { id: 'discipline', label: 'Discipline' },
  { id: 'grit', label: 'Grit' },
  { id: 'xp', label: 'XP & Shop' },
];
