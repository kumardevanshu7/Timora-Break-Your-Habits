import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mergeLocalAndCloudHabits,
  sanitizeHabitFromCloud,
} from '../src/services/cloudSanitize.ts';
import { useTimoraStore } from '../src/store/useTimoraStore.ts';
import { HABIT_MILESTONES, MAX_FORM_DAY, getLevelInfo } from '../src/config/levels.ts';
import {
  hasUnlockedFireStreakTab,
  isNoFapHabitText,
} from '../src/utils/nofapDetector.ts';
import { shouldShowLoginNudgePure, type LoginNudgeState } from '../src/utils/loginNudge.ts';
import type { Habit } from '../src/types.ts';

test('sanitizeHabitFromCloud neutralizes malformed numbers, invalid icons, and bad dates', () => {
  const h = sanitizeHabitFromCloud('bad-doc', {
    title: '  No Sugar  ',
    icon: 'not-a-real-icon',
    colorId: 'unknown-color',
    days: 'NaN-string',
    slips: -4,
    bestDays: Infinity,
    createdAt: 'yesterday',
    checkedDates: ['2026-12-20', 'bad-date', '2026-12-20', '2026-12-21'],
  });

  assert.equal(h.title, 'No Sugar');
  assert.equal(h.icon, 'sparkles');
  assert.equal(h.days, 0);
  assert.equal(h.slips, 0);
  assert.equal(h.bestDays, 0);
  assert.deepEqual(h.checkedDates, ['2026-12-20', '2026-12-21']);
  assert.match(h.createdAt, /^\d{4}-\d{2}-\d{2}$/);
});

test('mergeLocalAndCloudHabits keeps guest habits and unions checkedDates without data loss', () => {
  const remote: Habit[] = [
    {
      id: 'shared-1',
      title: 'No Reels',
      note: '',
      icon: 'moon',
      colorId: 'sky-breeze',
      days: 10,
      bestDays: 10,
      slips: 0,
      createdAt: '2026-12-01',
      checkedDates: ['2026-12-10', '2026-12-11'],
    },
  ];
  const local: Habit[] = [
    {
      id: 'shared-1',
      title: 'No Reels',
      note: '',
      icon: 'moon',
      colorId: 'sky-breeze',
      days: 11,
      bestDays: 11,
      slips: 0,
      createdAt: '2026-12-01',
      checkedDates: ['2026-12-11', '2026-12-12'],
    },
    {
      id: 'guest-only-2',
      title: 'No Smoking',
      note: '',
      icon: 'flame',
      colorId: 'mint-pop',
      days: 2,
      bestDays: 2,
      slips: 0,
      createdAt: '2026-12-20',
      checkedDates: ['2026-12-20', '2026-12-21'],
    },
  ];

  const merged = mergeLocalAndCloudHabits(local, remote);
  assert.equal(merged.length, 2);
  const shared = merged.find((h) => h.id === 'shared-1')!;
  assert.equal(shared.days, 11);
  assert.deepEqual(shared.checkedDates, ['2026-12-10', '2026-12-11', '2026-12-12']);
  assert.ok(merged.some((h) => h.id === 'guest-only-2'));
});

test('store starts clean, undoes bestDays accurately, and blocks check-in on archived habits', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  assert.equal(useTimoraStore.getState().habits.length, 0);
  assert.equal(useTimoraStore.getState().demoMode, false);

  const created = store.addHabit({
    title: 'No Doomscrolling',
    note: '',
    icon: 'smartphone-off',
    colorId: 'sky-breeze',
  })!;

  const today = '2026-12-22';
  store.toggleTodayCheckIn(created.id, today);
  let h = useTimoraStore.getState().habits.find((x) => x.id === created.id)!;
  assert.equal(h.days, 1);
  assert.equal(h.bestDays, 1);

  // Immediate undo reverts bestDays back to 0!
  store.toggleTodayCheckIn(created.id, today);
  h = useTimoraStore.getState().habits.find((x) => x.id === created.id)!;
  assert.equal(h.days, 0);
  assert.equal(h.bestDays, 0);

  // Archive blocks check-in
  store.toggleArchiveHabit(created.id);
  const res = store.toggleTodayCheckIn(created.id, today);
  assert.equal(res.updated, null);
  h = useTimoraStore.getState().habits.find((x) => x.id === created.id)!;
  assert.equal(h.days, 0);
});

test('saveUserProfile rejects under-13 age silently and keeps blank age as null', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  store.saveUserProfile({ name: 'Dev', age: null, biggestHabit: 'Added Sugar', gender: 'boy' });
  const state = useTimoraStore.getState();
  assert.equal(state.userProfile?.age, null);
  assert.equal(state.habits.length, 1);
  assert.equal(state.habits[0].title, 'No Added Sugar');
  assert.equal(state.habits[0].days, 0);

  store.saveUserProfile({ name: 'Kid', age: 10, biggestHabit: '', gender: 'girl' });
  assert.equal(useTimoraStore.getState().userProfile?.age, null);
});

test('shouldShowLoginNudgePure enforces max 2/day, 5h minimum gap, and hides when signed in', () => {
  const HOUR = 60 * 60 * 1000;
  const base = Date.UTC(2026, 11, 22, 9, 0, 0);
  const state: LoginNudgeState = {
    date: '2026-12-22',
    slot1Ms: base + 1 * HOUR,
    slot2Ms: base + 4 * HOUR, // Even if slot2Ms < lastShownMs + 5h, strict 5h gap wins!
    shownCount: 0,
    lastShownMs: 0,
  };

  assert.equal(shouldShowLoginNudgePure(state, base + 0.5 * HOUR, false), false);
  assert.equal(shouldShowLoginNudgePure(state, base + 1 * HOUR, true), false);
  assert.equal(shouldShowLoginNudgePure(state, base + 1 * HOUR, false), true);

  const afterFirst: LoginNudgeState = {
    ...state,
    shownCount: 1,
    lastShownMs: base + 1 * HOUR,
  };
  assert.equal(shouldShowLoginNudgePure(afterFirst, base + 4 * HOUR, false), false);
  assert.equal(shouldShowLoginNudgePure(afterFirst, base + 5.9 * HOUR, false), false);
  assert.equal(shouldShowLoginNudgePure(afterFirst, base + 6 * HOUR, false), true);

  const afterSecond: LoginNudgeState = {
    ...afterFirst,
    shownCount: 2,
    lastShownMs: base + 6 * HOUR,
  };
  assert.equal(shouldShowLoginNudgePure(afterSecond, base + 14 * HOUR, false), false);
});

test('completeOnboarding records versionCode and resetLocalAccountSession wipes clean with zero seed habits', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  assert.equal(useTimoraStore.getState().habits.length, 0);

  store.completeOnboarding();
  const state = useTimoraStore.getState();
  assert.equal(state.hasSeenOnboarding, true);
  assert.equal(state.showOnboardingOverlay, false);
  assert.equal(state.lastSeenAppVersionCode, 7);
});

test('milestone ladder extends smoothly from 7d through 150, 170, 190, 210, 217 up to 365d', () => {
  assert.equal(MAX_FORM_DAY, 365);
  for (const m of [7, 9, 11, 17, 21, 37, 43, 50, 70, 90, 120, 150, 170, 190, 210, 217, 240, 270, 300, 330, 365]) {
    assert.ok(HABIT_MILESTONES.includes(m), `missing milestone ${m}`);
  }
  assert.equal(getLevelInfo(150).targetDays, 170);
  assert.equal(getLevelInfo(210).targetDays, 217);
  assert.equal(getLevelInfo(365).label, 'Year Legend');
  assert.equal(getLevelInfo(365).barRatio, 1);
});

test('nofapDetector matches 20+ English & Hinglish variations and unlocks Fire Streak at Day 9', () => {
  const positives = [
    'NoFap',
    'No fap challenge',
    'Quit fapping',
    'Stop masturbation',
    'No masturbate',
    'Quit porn',
    'No pornography',
    'No p0rn',
    'Block XXX sites',
    'No NSFW',
    'No hentai',
    'Save dhatu',
    'Save daatu',
    'Semen retention',
    'Brahmacharya',
    'No nut November',
    'No self-pleasure',
    'Quit hand practice',
    'Stop jerking off',
    'No gooning',
    'Control lust',
    'No adult sites',
    'Celibacy',
  ];
  for (const phrase of positives) {
    assert.equal(isNoFapHabitText(phrase), true, `Expected positive match for "${phrase}"`);
  }
  assert.equal(isNoFapHabitText('No Added Sugar'), false);
  assert.equal(isNoFapHabitText('No Doomscrolling'), false);
  assert.equal(isNoFapHabitText('No Smoking'), false);

  const day8: Habit = {
    id: 'nf1',
    title: 'NoFap',
    note: '',
    icon: 'flame',
    colorId: 'sky-breeze',
    days: 8,
    bestDays: 8,
    slips: 0,
    createdAt: '2026-12-10',
    checkedDates: [],
  };
  assert.equal(hasUnlockedFireStreakTab([day8]), false);
  assert.equal(hasUnlockedFireStreakTab([{ ...day8, days: 9 }]), true);
});
