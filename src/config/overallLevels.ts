import type { Habit } from '../types';
import {
  EVOLUTION_STAGES,
  getEvolutionStageForLevel,
  type EvolutionStage,
} from './evolution';
import { HABIT_MILESTONES } from './levels';

export const MAX_OVERALL_LEVEL = 100;

/** Simple, fair, transparent XP rewards per action */
export const XP_PER_CLEAN_DAY = 12;
export const XP_PER_BALANCED_FIFTH_DAY = 25;

export const MILESTONE_XP_BONUS: Record<number, number> = {
  7: 30,
  9: 35,
  11: 40,
  17: 55,
  21: 70,
  37: 110,
  43: 125,
  50: 180,
  70: 240,
  90: 300,
  120: 360,
  150: 450,
  170: 500,
  190: 550,
  210: 600,
  217: 640,
  240: 700,
  270: 780,
  300: 880,
  330: 960,
  365: 1200,
};

/**
 * XP required to advance FROM `level` -> `level + 1`.
 * Smooth RPG ramp so early levels feel super rewarding while Lv 100 is an iconic climb.
 */
export function xpForNextLevel(level: number): number {
  if (level >= MAX_OVERALL_LEVEL) return 0;
  return 40 + (level - 1) * 14;
}

export interface OverallLevelStatus {
  level: number;
  maxLevel: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNext: number;
  progressRatio: number;
  /** Breakdown so users see EXACTLY how their score is earned! */
  dailyXp: number;
  milestoneXp: number;
  consistencyXp: number;
  penaltyXp: number;
  totalFalls: number;
  fifthHighestDays: number;
  totalCleanDays: number;
  milestonesCleared: number;
  /** Evolution stage (1..10, evolving every 10th level!) */
  evolution: EvolutionStage;
  nextEvolution: EvolutionStage | null;
  levelsToNextEvolution: number;
  /** Compatibility flags for top bar styling */
  isSuperSaiyanLogo: boolean;
  isRadiantBlue: boolean;
  top5: Array<{ rank: number; habit: Habit | null; days: number }>;
}

function safeDays(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/**
 * Computes Overall Level 1 -> 100 strictly from live habit progress:
 *  - +12 XP for every clean day (preserved on archived habits so archiving never erases progress)
 *  - Milestone bonuses (+30 to +1200 XP) every time a habit hits 7→365d milestones
 *  - +25 XP × 5th-highest active habit streak (rewards staying balanced across 5 active habits!)
 */
export function computeOverallLevel(
  habits: Habit[],
  forceSaiyanPreview = false
): OverallLevelStatus {
  const active = habits.filter((h) => !h.archived);
  const sorted = [...active].sort(
    (a, b) => safeDays(b.days) - safeDays(a.days) || safeDays(b.bestDays) - safeDays(a.bestDays)
  );

  // Include both active and archived habits for lifetime clean days, milestones & penalties
  // so archiving a habit never unfairly wipes earned XP while leaving fall penalties behind.
  const totalCleanDays = habits.reduce((sum, h) => sum + safeDays(h.days), 0);
  const dailyXp = totalCleanDays * XP_PER_CLEAN_DAY;

  let milestoneXp = 0;
  let milestonesCleared = 0;
  for (const h of habits) {
    const d = safeDays(h.days);
    for (const m of HABIT_MILESTONES) {
      if (d >= m) {
        milestonesCleared += 1;
        milestoneXp += MILESTONE_XP_BONUS[m] ?? 50;
      }
    }
  }

  const fifthHighestDays = sorted.length >= 5 ? safeDays(sorted[4].days) : 0;
  const consistencyXp = fifthHighestDays * XP_PER_BALANCED_FIFTH_DAY;

  let penaltyXp = 0;
  let totalFalls = 0;
  for (const h of habits) {
    if (Array.isArray(h.fallLogs)) {
      totalFalls += h.fallLogs.length;
      for (const entry of h.fallLogs) {
        if (typeof entry.xpPenalty === 'number' && Number.isFinite(entry.xpPenalty) && entry.xpPenalty > 0) {
          penaltyXp += Math.floor(entry.xpPenalty);
        }
      }
    }
  }

  const totalXp = Math.max(0, dailyXp + milestoneXp + consistencyXp - penaltyXp);

  // Walk XP ladder 1 -> 100
  let level = 1;
  let remaining = totalXp;
  while (level < MAX_OVERALL_LEVEL) {
    const req = xpForNextLevel(level);
    if (remaining >= req) {
      remaining -= req;
      level += 1;
    } else {
      break;
    }
  }

  const xpForNext = level >= MAX_OVERALL_LEVEL ? 0 : xpForNextLevel(level);
  const progressRatio =
    level >= MAX_OVERALL_LEVEL
      ? 1
      : xpForNext > 0
        ? Math.min(1, Math.max(0, remaining / xpForNext))
        : 0;

  const evolution = getEvolutionStageForLevel(forceSaiyanPreview ? Math.max(level, 50) : level);
  const nextEvolution =
    evolution.stage < EVOLUTION_STAGES.length
      ? EVOLUTION_STAGES[evolution.stage]
      : null;
  const levelsToNextEvolution = nextEvolution ? Math.max(0, nextEvolution.minLevel - level) : 0;

  const top5 = Array.from({ length: 5 }, (_, idx) => ({
    rank: idx + 1,
    habit: sorted[idx] ?? null,
    days: sorted[idx] ? safeDays(sorted[idx].days) : 0,
  }));

  return {
    level,
    maxLevel: MAX_OVERALL_LEVEL,
    totalXp,
    xpIntoLevel: level >= MAX_OVERALL_LEVEL ? 0 : remaining,
    xpForNext,
    progressRatio,
    dailyXp,
    milestoneXp,
    consistencyXp,
    penaltyXp,
    totalFalls,
    fifthHighestDays,
    totalCleanDays,
    milestonesCleared,
    evolution,
    nextEvolution,
    levelsToNextEvolution,
    isSuperSaiyanLogo: level >= 50 || forceSaiyanPreview,
    isRadiantBlue: level >= 30 && level < 50 && !forceSaiyanPreview,
    top5,
  };
}
