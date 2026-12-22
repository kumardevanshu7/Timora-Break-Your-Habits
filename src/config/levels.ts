import type { LevelInfo, SaiyanForm } from '../types';

export interface LevelStage {
  index: number;
  label: string;
  shortLabel: string;
  prevTargetDays: number;
  targetDays: number;
  addedDays: number;
  tagline: string;
  saiyanForm?: Exclude<SaiyanForm, 'none'>;
}

/**
 * Extended cumulative habit progression ladder (same bar expands every tier!):
 * Starter: 0 -> 7d
 * Lv 1:    7 -> 9d   (+2)
 * Lv 2:    9 -> 11d  (+2)
 * Lv 3:   11 -> 17d  (+6)
 * Lv 4:   17 -> 21d  (+4)
 * Lv 5:   21 -> 37d  (+16)
 * Lv 6:   37 -> 43d  (+6)
 * Lv 7:   43 -> 50d  (+7)   -> Super Saiyan 1 (SSJ 1)
 * Lv 8:   50 -> 70d  (+20)  -> Super Saiyan 2 (SSJ 2 — lightning sparks!)
 * Lv 9:   70 -> 90d  (+20)  -> Super Saiyan 3 (SSJ 3 — long golden mane!)
 * Lv 10:  90 -> 120d (+30)  -> Super Saiyan Blue (God Cyan!)
 * Lv 11: 120 -> 150d (+30)  -> Super Saiyan Rosé (Legend Magenta!)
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
    tagline: '+6 days added. Power level surging near Super Saiyan!',
  },
  {
    index: 7,
    label: 'Super Saiyan 1',
    shortLabel: 'SSJ 1',
    prevTargetDays: 43,
    targetDays: 50,
    addedDays: 7,
    tagline: 'Day 50 awakens your golden Super Saiyan form!',
    saiyanForm: 'ssj1',
  },
  {
    index: 8,
    label: 'Super Saiyan 2',
    shortLabel: 'SSJ 2',
    prevTargetDays: 50,
    targetDays: 70,
    addedDays: 20,
    tagline: 'Day 70 unlocks sharper spikes & crackling lightning!',
    saiyanForm: 'ssj2',
  },
  {
    index: 9,
    label: 'Super Saiyan 3',
    shortLabel: 'SSJ 3',
    prevTargetDays: 70,
    targetDays: 90,
    addedDays: 20,
    tagline: 'Day 90 awakens the full golden mane & stoic focus!',
    saiyanForm: 'ssj3',
  },
  {
    index: 10,
    label: 'Super Saiyan Blue',
    shortLabel: 'Blue',
    prevTargetDays: 90,
    targetDays: 120,
    addedDays: 30,
    tagline: 'Day 120 achieves calm, radiant cyan mastery!',
    saiyanForm: 'blue',
  },
  {
    index: 11,
    label: 'Super Saiyan Rosé',
    shortLabel: 'Rosé',
    prevTargetDays: 120,
    targetDays: 150,
    addedDays: 30,
    tagline: 'Day 150 crowns you an unstoppable Rosé legend!',
    saiyanForm: 'rose',
  },
];

export const SUPER_SAIYAN_DAY = 50;
export const MAX_FORM_DAY = 150;

export const HABIT_MILESTONES = LEVEL_STAGES.map((s) => s.targetDays);

export function getLevelInfo(days: number): LevelInfo {
  const safeDays = Math.max(0, Math.floor(days));
  const isSuperSaiyan = safeDays >= SUPER_SAIYAN_DAY;

  if (safeDays >= MAX_FORM_DAY) {
    const last = LEVEL_STAGES[LEVEL_STAGES.length - 1];
    return {
      index: last.index,
      label: 'Rosé Legend',
      shortLabel: 'Rosé ⚡',
      targetDays: MAX_FORM_DAY,
      prevTargetDays: last.prevTargetDays,
      addedDays: last.addedDays,
      isSuperSaiyan: true,
      barRatio: 1,
      segmentRatio: 1,
      daysLeft: 0,
      nextTargetDays: null,
      tagline: `Maximum form achieved — ${safeDays} days of pure mastery.`,
    };
  }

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
    label: stage.label,
    shortLabel: stage.shortLabel,
    targetDays: stage.targetDays,
    prevTargetDays: stage.prevTargetDays,
    addedDays: stage.addedDays,
    isSuperSaiyan,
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
  return HABIT_MILESTONES.some((m) => prevDays < m && newDays >= m);
}

/** Ascended anime Saiyan transformation earned at exact extended day thresholds */
export function getHabitSaiyanForm(days: number): SaiyanForm {
  if (days >= 150) return 'rose';
  if (days >= 120) return 'blue';
  if (days >= 90) return 'ssj3';
  if (days >= 70) return 'ssj2';
  if (days >= 50) return 'ssj1';
  return 'none';
}
