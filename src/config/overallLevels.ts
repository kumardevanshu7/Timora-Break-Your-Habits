import type { Habit } from '../types';

export interface OverallLevelStage {
  level: number;
  title: string;
  requiredTasks: number;
  /** Every one of the top K=5 habits must reach at least targetDays */
  targetDays: number;
  prevTargetDays: number;
  /** Color theme hint for the mascot logo */
  form: 'bluish-white' | 'radiant-blue' | 'super-saiyan';
  tagline: string;
}

/**
 * Exact Top-5 Overall Level Progression (Level 1 -> Level 10).
 * Rule: Clear Level L when ANY 5 habits each have >= targetDays cumulative clean days.
 * At Level 10, Timora's logo/mascot permanently transforms from light bluish-white
 * into golden Super Saiyan yellow with animated flame aura & lightning!
 */
export const OVERALL_REQUIRED_TASKS = 5;

export const OVERALL_LEVEL_STAGES: OverallLevelStage[] = [
  { level: 1, title: 'Ice Spark', requiredTasks: 5, targetDays: 7, prevTargetDays: 0, form: 'bluish-white', tagline: 'Any 5 habits reach 7 days.' },
  { level: 2, title: 'Frost Flame', requiredTasks: 5, targetDays: 9, prevTargetDays: 7, form: 'bluish-white', tagline: 'Any 5 habits reach 9 days (+2d).' },
  { level: 3, title: 'Azure Wisp', requiredTasks: 5, targetDays: 11, prevTargetDays: 9, form: 'bluish-white', tagline: 'Any 5 habits reach 11 days (+2d).' },
  { level: 4, title: 'Glow Sprite', requiredTasks: 5, targetDays: 17, prevTargetDays: 11, form: 'bluish-white', tagline: 'Any 5 habits reach 17 days (+6d).' },
  { level: 5, title: 'Sky Blaze', requiredTasks: 5, targetDays: 21, prevTargetDays: 17, form: 'radiant-blue', tagline: 'Any 5 habits reach 21 days (+4d).' },
  { level: 6, title: 'Volt Flame', requiredTasks: 5, targetDays: 37, prevTargetDays: 21, form: 'radiant-blue', tagline: 'Any 5 habits reach 37 days (+16d).' },
  { level: 7, title: 'Nova Spirit', requiredTasks: 5, targetDays: 43, prevTargetDays: 37, form: 'radiant-blue', tagline: 'Any 5 habits reach 43 days (+6d).' },
  { level: 8, title: 'Aurora Flame', requiredTasks: 5, targetDays: 50, prevTargetDays: 43, form: 'radiant-blue', tagline: 'Any 5 habits reach 50 days (+7d).' },
  { level: 9, title: 'Ascended Glow', requiredTasks: 5, targetDays: 60, prevTargetDays: 50, form: 'radiant-blue', tagline: 'Any 5 habits reach 60 days (+10d).' },
  { level: 10, title: 'Super Saiyan', requiredTasks: 5, targetDays: 75, prevTargetDays: 60, form: 'super-saiyan', tagline: 'Any 5 habits reach 75 days — golden logo unlocked ⚡' },
];

export interface TopHabitContribution {
  rank: number;
  habit: Habit | null;
  days: number;
  qualifiedForNext: boolean;
  /** Capped absolute progress toward next target [0..1] */
  absRatio: number;
  /** Segment progress from prevTarget -> nextTarget [0..1] */
  segmentRatio: number;
  daysNeeded: number;
}

export interface OverallLevelStatus {
  /** Highest level fully cleared right now (0..10) */
  clearedLevel: number;
  /** Current stage title */
  currentTitle: string;
  /** Active display level (0 before clearing Lv 1, 1..10 once cleared) */
  displayLevel: number;
  /** Next stage waiting to be cleared, or null when Lv 10 is maxed */
  nextStage: OverallLevelStage | null;
  /** Number of habits currently >= nextStage.targetDays (0..5+) */
  qualifiedForNextCount: number;
  /** The 5th-highest habit streak d_(5); governs clearedLevel directly */
  fifthHighestDays: number;
  /** Top 5 habits sorted descending with exact fractional contribution */
  top5: TopHabitContribution[];
  /** Smooth segment bar percentage toward next level (0..1) */
  progressRatio: number;
  /** Absolute progress ratio sum(min(d_i, T_next)/T_next) / 5 (0..1) */
  absoluteRatio: number;
  /** Exact sum of missing task-days across top 5 habits to clear next level */
  remainingTaskDays: number;
  /** True when clearedLevel === 10 (or unlocked/previewed) */
  isSuperSaiyanLogo: boolean;
  /** True once 5 tasks hit >= 21 days (subtle electric sky aura preview) */
  isRadiantBlue: boolean;
  /** Raw total days across top 5 */
  top5TotalDays: number;
  /** Formula string for UI transparency */
  formulaLabel: string;
}

/**
 * Computes the complete Overall Level (1..10) state from habits using the
 * Order-Statistic Top-K Algorithm (K = 5):
 *
 *   Let sorted streaks be d_(1) >= d_(2) >= ... >= d_(n) (0-padded if n < 5).
 *   1. Cleared Level:  L = max { l ∈ {0..10} | d_(5) >= T_l }, where T_0 = 0.
 *   2. Next Target:    T_next = T_{L+1}, T_prev = T_L.
 *   3. Top-5 Segment:  P_seg = (1/5) * Σ_{i=1..5} clamp((d_(i) - T_prev) / (T_next - T_prev), 0, 1)
 *   4. Missing Work:   R = Σ_{i=1..5} max(0, T_next - d_(i))
 *   5. Logo Form:      L == 10  ==>  Super Saiyan Golden Yellow Aura!
 */
export function computeOverallLevel(
  habits: Habit[],
  forceSaiyanPreview = false
): OverallLevelStatus {
  const sorted = [...habits].sort((a, b) => b.days - a.days || b.bestDays - a.bestDays);

  const paddedDays: number[] = [];
  for (let i = 0; i < OVERALL_REQUIRED_TASKS; i++) {
    paddedDays.push(Math.max(0, sorted[i]?.days ?? 0));
  }

  // Order statistic d_(5): governs exact cleared level monotonically!
  const fifthHighestDays = paddedDays[OVERALL_REQUIRED_TASKS - 1] ?? 0;

  let clearedLevel = 0;
  for (const stage of OVERALL_LEVEL_STAGES) {
    if (fifthHighestDays >= stage.targetDays) {
      clearedLevel = stage.level;
    } else {
      break;
    }
  }

  const maxLevel = OVERALL_LEVEL_STAGES.length;
  const isMaxed = clearedLevel >= maxLevel;
  const currentStage = clearedLevel > 0 ? OVERALL_LEVEL_STAGES[clearedLevel - 1] : null;
  const nextStage = isMaxed ? null : OVERALL_LEVEL_STAGES[clearedLevel];

  const prevTarget = currentStage ? currentStage.targetDays : 0;
  const nextTarget = nextStage ? nextStage.targetDays : 75;
  const span = Math.max(1, nextTarget - prevTarget);

  const top5: TopHabitContribution[] = paddedDays.map((d, idx) => {
    const habit = sorted[idx] ?? null;
    if (isMaxed) {
      return {
        rank: idx + 1,
        habit,
        days: d,
        qualifiedForNext: true,
        absRatio: 1,
        segmentRatio: 1,
        daysNeeded: 0,
      };
    }
    const clampedAbs = Math.min(d, nextTarget) / nextTarget;
    const clampedSeg = Math.min(1, Math.max(0, (d - prevTarget) / span));
    return {
      rank: idx + 1,
      habit,
      days: d,
      qualifiedForNext: d >= nextTarget,
      absRatio: clampedAbs,
      segmentRatio: clampedSeg,
      daysNeeded: Math.max(0, nextTarget - d),
    };
  });

  const qualifiedForNextCount = isMaxed
    ? OVERALL_REQUIRED_TASKS
    : habits.filter((h) => h.days >= nextTarget).length;

  const progressRatio = isMaxed
    ? 1
    : top5.reduce((acc, item) => acc + item.segmentRatio, 0) / OVERALL_REQUIRED_TASKS;

  const absoluteRatio = isMaxed
    ? 1
    : top5.reduce((acc, item) => acc + item.absRatio, 0) / OVERALL_REQUIRED_TASKS;

  const remainingTaskDays = isMaxed
    ? 0
    : top5.reduce((acc, item) => acc + item.daysNeeded, 0);

  const top5TotalDays = paddedDays.reduce((a, b) => a + b, 0);

  const isSuperSaiyanLogo = clearedLevel >= 10 || forceSaiyanPreview;
  const isRadiantBlue = !isSuperSaiyanLogo && clearedLevel >= 5;

  const formulaLabel = isMaxed
    ? 'd(5) ≥ 75 → Level 10 Max (Super Saiyan Golden Logo)'
    : `P = (1/5) Σ clamp((dᵢ − ${prevTarget}) / ${span}, 0, 1)`;

  return {
    clearedLevel,
    currentTitle: isSuperSaiyanLogo
      ? 'Super Saiyan'
      : currentStage
        ? currentStage.title
        : 'Rookie Spark',
    displayLevel: forceSaiyanPreview ? Math.max(clearedLevel, 10) : clearedLevel,
    nextStage,
    qualifiedForNextCount: Math.min(OVERALL_REQUIRED_TASKS, qualifiedForNextCount),
    fifthHighestDays,
    top5,
    progressRatio,
    absoluteRatio,
    remainingTaskDays,
    isSuperSaiyanLogo,
    isRadiantBlue,
    top5TotalDays,
    formulaLabel,
  };
}
