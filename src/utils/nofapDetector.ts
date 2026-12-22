import type { Habit } from '../types';

export const NOFAP_STREAK_UNLOCK_DAYS = 9;

/**
 * 25+ English & Hinglish patterns covering NoFap, retention, porn, masturbation,
 * Save Dhatu / Brahmacharya, and common slang/obfuscations users type.
 */
const NOFAP_PATTERNS: RegExp[] = [
  /\bno\s*fap\b/i,
  /\bfap(?:ping|s)?\b/i,
  /\bmasturbat(?:e|ion|ing|ed)\b/i,
  /\bm[\W_*0-9]*sturb/i,
  /\bporn(?:ography|hub|s)?\b/i,
  /\bp[\W_*0-9]*rn\b/i,
  /\bxxx\b/i,
  /\bnsfw\b/i,
  /\bhentai\b/i,
  /\berotic(?:a)?\b/i,
  /\bsave\s*d[ha]{1,2}a*t[uo]+\b/i,
  /\bd[ha]{1,2}a*t[uo]+\s*(?:save|raksha|bachao|suraksha)\b/i,
  /\bdha+tu\b/i,
  /\bda+tu\b/i,
  /\bsemen\s*retention\b/i,
  /\bsr\s*streak\b/i,
  /\bbrahm[a]?chary[a]?\b/i,
  /\bno\s*nut\b/i,
  /\bnonut\b/i,
  /\bself[\s-]*pleasur(?:e|ing)\b/i,
  /\bhand\s*practice\b/i,
  /\bjerk(?:ing)?\s*off\b/i,
  /\bgoon(?:ing)?\b/i,
  /\blust(?:ful)?\b/i,
  /\badult\s*(?:content|sites?|videos?|reels?)\b/i,
  /\bcelibacy\b/i,
  /\bsexual\s*urges?\b/i,
  /\bhila+n?a\b/i,
  /\bmutth\b/i,
  /\bmuth(?:i|marna)?\b/i,
  /\bveerya\b/i,
  /\bojas\b/i,
  /\bsperm\b/i,
  /\bsemen\b/i,
  /\bejaculat\w*\b/i,
  /\bnightfall\b/i,
  /\bwet\s*dreams?\b/i,
  /\bnude[s]?\b/i,
  /\bsex\s*addict\w*\b/i,
  /\bedging\b/i,
];

export function isNoFapHabitText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  return NOFAP_PATTERNS.some((re) => re.test(clean));
}

export function isNoFapHabit(habit: Pick<Habit, 'title' | 'note'>): boolean {
  return isNoFapHabitText(`${habit.title} ${habit.note ?? ''}`);
}

export function getNoFapHabits(habits: Habit[]): Habit[] {
  return habits.filter((h) => !h.archived && isNoFapHabit(h));
}

export function hasUnlockedFireStreakTab(habits: Habit[]): boolean {
  return getNoFapHabits(habits).some((h) => h.days >= NOFAP_STREAK_UNLOCK_DAYS);
}

export function getUnlockedFireStreakHabits(habits: Habit[]): Habit[] {
  return getNoFapHabits(habits)
    .filter((h) => h.days >= NOFAP_STREAK_UNLOCK_DAYS)
    .sort((a, b) => b.days - a.days || b.bestDays - a.bestDays);
}
