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
 * Extended cumulative habit progression ladder (0 -> 365 days full year!):
 * Starter:  0 ->   7d
 * Lv 1:     7 ->   9d  (+2)
 * Lv 2:     9 ->  11d  (+2)
 * Lv 3:    11 ->  17d  (+6)
 * Lv 4:    17 ->  21d  (+4)
 * Lv 5:    21 ->  37d  (+16)
 * Lv 6:    37 ->  43d  (+6)
 * Lv 7:    43 ->  50d  (+7)   -> Super Saiyan 1 (SSJ 1)
 * Lv 8:    50 ->  70d  (+20)  -> Super Saiyan 2 (SSJ 2 — lightning sparks!)
 * Lv 9:    70 ->  90d  (+20)  -> Super Saiyan 3 (SSJ 3 — long golden mane!)
 * Lv 10:   90 -> 120d  (+30)  -> Super Saiyan Blue (God Cyan!)
 * Lv 11:  120 -> 150d  (+30)  -> Super Saiyan Rosé (Legend Magenta!)
 * Lv 12:  150 -> 170d  (+20)  -> Rosé Ascended
 * Lv 13:  170 -> 190d  (+20)  -> Iron Discipline
 * Lv 14:  190 -> 210d  (+20)  -> Unbroken Will
 * Lv 15:  210 -> 217d  (+7)   -> 31-Week Milestone
 * Lv 16:  217 -> 240d  (+23)  -> 8-Month Titan
 * Lv 17:  240 -> 270d  (+30)  -> 9-Month Sovereign
 * Lv 18:  270 -> 300d  (+30)  -> 300-Day Spartan
 * Lv 19:  300 -> 330d  (+30)  -> 11-Month Immortal
 * Lv 20:  330 -> 365d  (+35)  -> Full Year Legend (365d!)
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
  {
    index: 12,
    label: 'Rosé Ascended',
    shortLabel: '170d',
    prevTargetDays: 150,
    targetDays: 170,
    addedDays: 20,
    tagline: '170 days strong — past the 5-month mark with total calm.',
    saiyanForm: 'rose',
  },
  {
    index: 13,
    label: 'Iron Discipline',
    shortLabel: '190d',
    prevTargetDays: 170,
    targetDays: 190,
    addedDays: 20,
    tagline: '190 days clean — discipline now feels like second nature.',
    saiyanForm: 'rose',
  },
  {
    index: 14,
    label: 'Unbroken Will',
    shortLabel: '210d',
    prevTargetDays: 190,
    targetDays: 210,
    addedDays: 20,
    tagline: '210 days (7 months!) of unshakable self-control.',
    saiyanForm: 'rose',
  },
  {
    index: 15,
    label: '31-Week Milestone',
    shortLabel: '217d',
    prevTargetDays: 210,
    targetDays: 217,
    addedDays: 7,
    tagline: '217 days — 31 full weeks of choosing your future self.',
    saiyanForm: 'rose',
  },
  {
    index: 16,
    label: '8-Month Titan',
    shortLabel: '240d',
    prevTargetDays: 217,
    targetDays: 240,
    addedDays: 23,
    tagline: '240 days — your old habit no longer defines you.',
    saiyanForm: 'rose',
  },
  {
    index: 17,
    label: '9-Month Sovereign',
    shortLabel: '270d',
    prevTargetDays: 240,
    targetDays: 270,
    addedDays: 30,
    tagline: '270 days clean — three full seasons of pure consistency.',
    saiyanForm: 'rose',
  },
  {
    index: 18,
    label: '300-Day Spartan',
    shortLabel: '300d',
    prevTargetDays: 270,
    targetDays: 300,
    addedDays: 30,
    tagline: '300 days — elite focus few people ever reach.',
    saiyanForm: 'rose',
  },
  {
    index: 19,
    label: '11-Month Immortal',
    shortLabel: '330d',
    prevTargetDays: 300,
    targetDays: 330,
    addedDays: 30,
    tagline: '330 days — one final month before the full-year crown!',
    saiyanForm: 'rose',
  },
  {
    index: 20,
    label: 'Year Legend',
    shortLabel: '365d',
    prevTargetDays: 330,
    targetDays: 365,
    addedDays: 35,
    tagline: '365 clean days — a full year of legendary transformation!',
    saiyanForm: 'rose',
  },
];

export const SUPER_SAIYAN_DAY = 50;
export const MAX_FORM_DAY = 365;

export const HABIT_MILESTONES = LEVEL_STAGES.map((s) => s.targetDays);

export function getLevelInfo(days: number): LevelInfo {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;
  const isSuperSaiyan = safeDays >= SUPER_SAIYAN_DAY;

  if (safeDays >= MAX_FORM_DAY) {
    const last = LEVEL_STAGES[LEVEL_STAGES.length - 1];
    return {
      index: last.index,
      label: 'Year Legend',
      shortLabel: '365d ⚡',
      targetDays: MAX_FORM_DAY,
      prevTargetDays: last.prevTargetDays,
      addedDays: last.addedDays,
      isSuperSaiyan: true,
      barRatio: 1,
      segmentRatio: 1,
      daysLeft: 0,
      nextTargetDays: null,
      tagline: `Full-year crown achieved — ${safeDays} days of pure mastery.`,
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
  if (!Number.isFinite(prevDays) || !Number.isFinite(newDays)) return false;
  if (newDays <= prevDays) return false;
  return HABIT_MILESTONES.some((m) => prevDays < m && newDays >= m);
}

/** Ascended anime Saiyan transformation earned at exact extended day thresholds */
export function getHabitSaiyanForm(days: number): SaiyanForm {
  const safe = Number.isFinite(days) ? days : 0;
  if (safe >= 150) return 'rose';
  if (safe >= 120) return 'blue';
  if (safe >= 90) return 'ssj3';
  if (safe >= 70) return 'ssj2';
  if (safe >= 50) return 'ssj1';
  return 'none';
}
