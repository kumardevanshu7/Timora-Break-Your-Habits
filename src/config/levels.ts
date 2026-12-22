import type { LevelInfo } from '../types';

export interface LevelStage {
  index: number;
  label: string;
  shortLabel: string;
  prevTargetDays: number;
  targetDays: number;
  addedDays: number;
  tagline: string;
}

/**
 * Exact cumulative milestone ladder requested for Timora:
 * Starter: 0 -> 7 days
 * Level 1: 7 -> 9 days (+2)
 * Level 2: 9 -> 11 days (+2)
 * Level 3: 11 -> 17 days (+6)
 * Level 4: 17 -> 21 days (+4)
 * Level 5: 21 -> 37 days (+16)
 * Level 6: 37 -> 43 days (+6)
 * Level 7: 43 -> 50 days (+7) -> SUPER SAIYAN UNLOCKED!
 */
export const LEVEL_STAGES: LevelStage[] = [
  {
    index: 0,
    label: 'Starter',
    shortLabel: 'Start',
    prevTargetDays: 0,
    targetDays: 7,
    addedDays: 7,
    tagline: 'First 7 days break the autopilot loop.',
  },
  {
    index: 1,
    label: 'Level 1',
    shortLabel: 'Lv 1',
    prevTargetDays: 7,
    targetDays: 9,
    addedDays: 2,
    tagline: '+2 days added to your bar. Momentum unlocked!',
  },
  {
    index: 2,
    label: 'Level 2',
    shortLabel: 'Lv 2',
    prevTargetDays: 9,
    targetDays: 11,
    addedDays: 2,
    tagline: '+2 more days. Double digits look great on you.',
  },
  {
    index: 3,
    label: 'Level 3',
    shortLabel: 'Lv 3',
    prevTargetDays: 11,
    targetDays: 17,
    addedDays: 6,
    tagline: '+6 days added. The old craving is losing its grip.',
  },
  {
    index: 4,
    label: 'Level 4',
    shortLabel: 'Lv 4',
    prevTargetDays: 17,
    targetDays: 21,
    addedDays: 4,
    tagline: '+4 days added. Reaching the iconic 21-day barrier!',
  },
  {
    index: 5,
    label: 'Level 5',
    shortLabel: 'Lv 5',
    prevTargetDays: 21,
    targetDays: 37,
    addedDays: 16,
    tagline: '+16 days added. Deep rewiring mode activated.',
  },
  {
    index: 6,
    label: 'Level 6',
    shortLabel: 'Lv 6',
    prevTargetDays: 37,
    targetDays: 43,
    addedDays: 6,
    tagline: '+6 days added. Power level surging near max!',
  },
  {
    index: 7,
    label: 'Super Saiyan',
    shortLabel: 'SSJ',
    prevTargetDays: 43,
    targetDays: 50,
    addedDays: 7,
    tagline: 'Day 50 unlocks your golden Super Saiyan form!',
  },
];

export const SUPER_SAIYAN_DAY = 50;

export function getLevelInfo(days: number): LevelInfo {
  const safeDays = Math.max(0, Math.floor(days));

  if (safeDays >= SUPER_SAIYAN_DAY) {
    return {
      index: 7,
      label: 'Super Saiyan',
      shortLabel: 'SSJ ⚡',
      targetDays: SUPER_SAIYAN_DAY,
      prevTargetDays: 43,
      addedDays: 7,
      isSuperSaiyan: true,
      barRatio: 1,
      segmentRatio: 1,
      daysLeft: 0,
      nextTargetDays: null,
      tagline:
        safeDays === SUPER_SAIYAN_DAY
          ? 'Super Saiyan unlocked! Golden aura achieved.'
          : `Ascended ${safeDays} days strong! Unstoppable aura.`,
    };
  }

  // Exact milestone transitions:
  // 0..6 -> Starter (target 7)
  // 7..8 -> Level 1 (now for 9 days)
  // 9..10 -> Level 2 (now for 11 days)
  // 11..16 -> Level 3 (now for 17 days)
  // 17..20 -> Level 4 (now for 21 days)
  // 21..36 -> Level 5 (now for 37 days)
  // 37..42 -> Level 6 (now for 43 days)
  // 43..49 -> Level 7 (pushing to 50 — Super Saiyan!)
  const stage =
    LEVEL_STAGES.find((s) => safeDays < s.targetDays) ??
    LEVEL_STAGES[LEVEL_STAGES.length - 1];

  const nextStage = LEVEL_STAGES[stage.index + 1] ?? null;
  const barRatio = Math.min(1, Math.max(0, safeDays / stage.targetDays));
  const segSpan = Math.max(1, stage.targetDays - stage.prevTargetDays);
  const segmentRatio = Math.min(
    1,
    Math.max(0, (safeDays - stage.prevTargetDays) / segSpan)
  );

  return {
    index: stage.index,
    label: stage.index === 7 ? 'Final Arc' : stage.label,
    shortLabel: stage.index === 7 ? 'Lv 7' : stage.shortLabel,
    targetDays: stage.targetDays,
    prevTargetDays: stage.prevTargetDays,
    addedDays: stage.addedDays,
    isSuperSaiyan: false,
    barRatio,
    segmentRatio,
    daysLeft: Math.max(0, stage.targetDays - safeDays),
    nextTargetDays: nextStage ? nextStage.targetDays : null,
    tagline: stage.tagline,
  };
}

/** Checks whether advancing from prevDays -> newDays crossed a milestone threshold */
export function didCrossMilestone(prevDays: number, newDays: number): boolean {
  if (newDays <= prevDays) return false;
  const milestones = [7, 9, 11, 17, 21, 37, 43, 50, 60, 75, 90, 100];
  return milestones.some((m) => prevDays < m && newDays >= m);
}

/** Ascended anime Saiyan transformation earned at higher streaks */
export function getHabitSaiyanForm(days: number): 'none' | 'ssj1' | 'ssj2' | 'ssj3' | 'blue' | 'rose' {
  if (days >= 100) return 'rose';
  if (days >= 90) return 'blue';
  if (days >= 75) return 'ssj3';
  if (days >= 60) return 'ssj2';
  if (days >= 50) return 'ssj1';
  return 'none';
}
