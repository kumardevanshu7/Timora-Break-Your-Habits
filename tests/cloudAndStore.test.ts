import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampStartedAtMs,
  mergeHabitsWithTombstones,
  mergeLocalAndCloudHabits,
  sanitizeHabitFromCloud,
  toLocalISODate,
} from '../src/services/cloudSanitize.ts';
import { getProfileGlassTheme, getShopItemCost } from '../src/config/xpShop.ts';
import { useTimoraStore } from '../src/store/useTimoraStore.ts';
import { IS_PLAY_BUILD, isDemoAdminEmail } from '../src/config/legal.ts';
import { OTA_CONFIG } from '../src/config/otaConfig.ts';
import { HABIT_MILESTONES, MAX_FORM_DAY, getLevelInfo } from '../src/config/levels.ts';
import { HABIT_PRESETS, getHabitIconOption, inferHabitIconFromTitle } from '../src/config/icons.ts';
import { PASTEL_COLORS } from '../src/config/colors.ts';
import { getEvolutionStageByNumber, getEvolutionStageForLevel } from '../src/config/evolution.ts';
import {
  LOAD_OUT_PRESETS,
  LOAD_OUT_PUBLIC_RELEASE,
  computeLoadOutPhase,
} from '../src/config/loadOut.ts';
import { computeOverallLevel } from '../src/config/overallLevels.ts';
import { ACHIEVEMENTS, evaluateAchievements } from '../src/config/achievements.ts';
import {
  CURRENT_PIN_KDF,
  createAppLockConfig,
  getPinLockoutDurationMs,
  shouldResetLockForVersion,
  upgradeAppLockConfigIfLegacy,
  verifyPin,
} from '../src/services/appLock.ts';
import {
  computeFallXpPenalty,
  formatHoldDaysLabel,
  formatLiveTimer,
  formatTotalHoursTimer,
  MS_PER_DAY,
} from '../src/utils/timer.ts';
import {
  hasUnlockedFireStreakTab,
  isNoFapHabitText,
} from '../src/utils/nofapDetector.ts';
import {
  getNextLoginNudgeDelayMs,
  shouldShowLoginNudgePure,
  type LoginNudgeState,
} from '../src/utils/loginNudge.ts';
import {
  enqueuePendingClearAll,
  enqueuePendingDelete,
  enqueuePendingUpsert,
  readPendingQueue,
} from '../src/utils/pendingSyncQueue.ts';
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

test('mergeLocalAndCloudHabits keeps newer updatedAtMs (Fall wins) and preserves guest habits', () => {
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
      startedAtMs: 1796000000000,
      updatedAtMs: 1000,
      fallLogs: [],
      checkedDates: ['2026-12-10', '2026-12-11'],
    },
    {
      id: 'shared-fall',
      title: 'No Sugar',
      note: '',
      icon: 'candy-off',
      colorId: 'mint-pop',
      days: 8,
      bestDays: 8,
      slips: 0,
      createdAt: '2026-12-01',
      startedAtMs: 1796000000000,
      updatedAtMs: 1000,
      fallLogs: [],
      checkedDates: ['2026-12-10'],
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
      startedAtMs: 1795999000000,
      updatedAtMs: 2000,
      fallLogs: [],
      checkedDates: ['2026-12-10', '2026-12-11', '2026-12-12'],
    },
    {
      id: 'shared-fall',
      title: 'No Sugar',
      note: '',
      icon: 'candy-off',
      colorId: 'mint-pop',
      days: 0,
      bestDays: 8,
      slips: 1,
      createdAt: '2026-12-01',
      startedAtMs: 1797700000000,
      updatedAtMs: 3000,
      fallLogs: [],
      checkedDates: ['2026-12-10'],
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
      startedAtMs: 1797700000000,
      updatedAtMs: 2500,
      fallLogs: [],
      checkedDates: ['2026-12-20', '2026-12-21'],
    },
  ];

  const merged = mergeLocalAndCloudHabits(local, remote);
  assert.equal(merged.length, 3);
  const shared = merged.find((h) => h.id === 'shared-1')!;
  assert.equal(shared.days, 11);
  assert.deepEqual(shared.checkedDates, ['2026-12-10', '2026-12-11', '2026-12-12']);
  // Crucial regression check: newer Fall (days: 0, updatedAtMs: 3000) MUST NOT resurrect stale cloud days: 8!
  const fell = merged.find((h) => h.id === 'shared-fall')!;
  assert.equal(fell.days, 0);
  assert.equal(fell.slips, 1);
  assert.ok(merged.some((h) => h.id === 'guest-only-2'));

  // Tombstone suppresses older active doc while allowing newer recreation after clearAll
  const withTombstones = mergeHabitsWithTombstones(
    local,
    remote,
    { 'shared-1': 5000 },
    {},
    2200
  );
  assert.equal(withTombstones.merged.some((h) => h.id === 'shared-1'), false);
  assert.equal(withTombstones.merged.some((h) => h.id === 'shared-fall'), true);
  assert.equal(withTombstones.merged.some((h) => h.id === 'guest-only-2'), true);
  assert.equal(withTombstones.tombstonesToPush.length, 0);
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
  assert.equal(state.lastSeenAppVersionCode, OTA_CONFIG.currentVersionCode);

  // Also ensure resetLocalAccountSession resets reminderTime to default
  store.setReminder(true, '07:15');
  store.resetLocalAccountSession();
  assert.equal(useTimoraStore.getState().reminderEnabled, false);
  assert.equal(useTimoraStore.getState().reminderTime, '20:30');
});

test('isDemoAdminEmail defaults fail-safe to play and allows only admin on sideload', () => {
  // SEC-09: without VITE_DIST_CHANNEL, default channel is fail-safe 'play'
  assert.equal(IS_PLAY_BUILD, true);
  assert.equal(isDemoAdminEmail('kumardevanshu3001@gmail.com'), false);
  // SEC-10: sideload build still allows strictly the admin email
  assert.equal(isDemoAdminEmail('kumardevanshu3001@gmail.com', false), true);
  assert.equal(isDemoAdminEmail('  KumarDevanshu3001@Gmail.COM  ', false), true);
  assert.equal(isDemoAdminEmail('otheruser@gmail.com', false), false);
  assert.equal(isDemoAdminEmail('', false), false);
  assert.equal(isDemoAdminEmail(null, false), false);
  assert.equal(isDemoAdminEmail(undefined, false), false);

  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const twoDaysAgo = Date.now() - (2 * MS_PER_DAY + 2 * 3600_000);
  const created = store.addHabit({
    title: 'No Soda',
    note: '',
    icon: 'droplets',
    colorId: 'sky-breeze',
    startedAtMs: twoDaysAgo,
  })!;
  assert.equal(created.days, 2);
  assert.equal(created.bestDays, 2);
  assert.equal(created.checkedDates.length, 2);
});

test('live timer auto-advances every 24h, celebrates Lv 2, and Fall logs reason + deducts XP', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const h = store.addHabit({
    title: 'No Junk Food',
    note: '',
    icon: 'pizza',
    colorId: 'peach-milk',
  })!;

  // Add second habit so XP clearly shows deduction after Fall
  const h2 = store.addHabit({
    title: 'No Sugar',
    note: '',
    icon: 'candy-off',
    colorId: 'mint-pop',
  })!;

  // Fast-forward h2 by 10 days (120+30+35+... -> comfortably past Lv 2!)
  for (let i = 0; i < 10; i++) store.advanceDemoDay(h2.id);

  const t0 = Date.now();
  // Simulate 4 full 24h days passing on h -> syncElapsedTimers advances days 0 -> 4 and celebrates Lv 2!
  useTimoraStore.setState((s) => ({
    habits: s.habits.map((x) => (x.id === h.id ? { ...x, startedAtMs: t0 - 4 * MS_PER_DAY } : x)),
    celebrationQueue: [],
  }));
  const changed = store.syncElapsedTimers(t0);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].days, 4);
  assert.equal(formatLiveTimer(8 * MS_PER_DAY + 3665_000), '193:01:05');
  assert.equal(formatTotalHoursTimer(34 * 3600_000 + 34 * 60_000 + 56_000), '34:34:56');
  assert.equal(formatTotalHoursTimer(48 * 3600_000 + 154_000), '48:02:34');
  assert.equal(formatHoldDaysLabel(48 * 3600_000 + 154_000), '2 days+');
  assert.equal(formatHoldDaysLabel(24 * 3600_000 + 1000), '1 day+');

  const xpBeforeFall = computeOverallLevel(useTimoraStore.getState().habits).totalXp;
  const penalty = computeFallXpPenalty(4); // 20 + 4*5 = 40 XP
  assert.equal(penalty, 40);

  store.recordFall(h.id, 'Late night pizza craving', penalty, 4 * MS_PER_DAY, t0);
  const afterState = useTimoraStore.getState();
  const fell = afterState.habits.find((x) => x.id === h.id)!;
  assert.equal(fell.days, 0);
  assert.equal(fell.slips, 1);
  assert.equal(fell.fallLogs.length, 1);
  assert.equal(fell.fallLogs[0].reason, 'Late night pizza craving');
  assert.equal(fell.fallLogs[0].xpPenalty, 40);

  const xpAfterStatus = computeOverallLevel(afterState.habits);
  assert.ok(xpAfterStatus.totalXp < xpBeforeFall);
  assert.equal(xpAfterStatus.penaltyXp, 40);

  // Verify overall Lv 2 celebration fires (not only Lv 10!)
  store.resetLocalAccountSession();
  const fresh = store.addHabit({
    title: 'No Reels',
    note: '',
    icon: 'moon',
    colorId: 'sky-breeze',
  })!;
  // 4 days * 12 XP = 48 XP >= 40 XP needed for Lv 1 -> Lv 2!
  for (let i = 0; i < 4; i++) store.advanceDemoDay(fresh.id);
  const q = useTimoraStore.getState().celebrationQueue;
  assert.ok(q.some((c) => c.kind === 'overall' && c.overallLevel === 2), 'Expected Overall Level 2 celebration');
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
    'Sperm',
  ];
  for (const phrase of positives) {
    assert.equal(isNoFapHabitText(phrase), true, `Expected positive match for "${phrase}"`);
  }
  assert.equal(isNoFapHabitText('No Added Sugar'), false);
  assert.equal(isNoFapHabitText('No Doomscrolling'), false);
  assert.equal(isNoFapHabitText('No Smoking'), false);
  // BUG-59 false-positive checks
  assert.equal(isNoFapHabitText('No PRN painkillers'), false);
  assert.equal(isNoFapHabitText('Morning Ojas yoga'), false);
  assert.equal(isNoFapHabitText('Lawn edging'), false);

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
    startedAtMs: Date.now() - 8 * MS_PER_DAY,
    fallLogs: [],
    checkedDates: [],
  };
  assert.equal(hasUnlockedFireStreakTab([day8]), false);
  assert.equal(hasUnlockedFireStreakTab([{ ...day8, days: 9 }]), true);
});

test('archive pauses quit timer (no phantom days) and editing archived habit keeps days frozen', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const now = Date.now();
  const h = store.addHabit({
    title: 'No Gaming',
    note: '',
    icon: 'gamepad-2',
    colorId: 'sky-breeze',
    startedAtMs: now - 5 * MS_PER_DAY,
  })!;
  assert.equal(h.days, 5);

  // Archive and simulate 30 days passing while archived
  const archived = store.toggleArchiveHabit(h.id)!;
  assert.equal(archived.archived, true);
  assert.ok(typeof archived.archivedAtMs === 'number' && archived.archivedAtMs > 0);
  useTimoraStore.setState((s) => ({
    habits: s.habits.map((x) =>
      x.id === h.id
        ? { ...x, archivedAtMs: (x.archivedAtMs ?? now) - 30 * MS_PER_DAY, startedAtMs: x.startedAtMs - 30 * MS_PER_DAY }
        : x
    ),
  }));

  // Editing an archived habit with a new startedAtMs must NOT alter days
  const edited = store.updateHabit(h.id, { title: 'No Late Gaming', startedAtMs: now - 20 * MS_PER_DAY })!;
  assert.equal(edited.title, 'No Late Gaming');
  assert.equal(edited.days, 5);

  // Unarchiving shifts startedAtMs forward by paused 30d so streak stays 5 days (not 35!)
  const unarchived = store.toggleArchiveHabit(h.id)!;
  assert.equal(unarchived.archived, false);
  assert.equal(unarchived.archivedAtMs, null);
  const changed = store.syncElapsedTimers(Date.now());
  assert.equal(changed.length, 0);
  const after = useTimoraStore.getState().habits.find((x) => x.id === h.id)!;
  assert.equal(after.days, 5);
});

test('recordFall removes todayISO while preserving earlier historical checkedDates', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const now = Date.now();
  const h = store.addHabit({
    title: 'No Coffee',
    note: '',
    icon: 'coffee',
    colorId: 'mint-pop',
    startedAtMs: now - 3 * MS_PER_DAY,
  })!;
  const beforeDates = [...h.checkedDates];
  const todayISO = new Date(now).getFullYear() + '-' + String(new Date(now).getMonth() + 1).padStart(2, '0') + '-' + String(new Date(now).getDate()).padStart(2, '0');
  assert.equal(beforeDates.length, 3);
  const fell = store.recordFall(h.id, 'Tired morning', Number.NaN, Number.NaN, now)!;
  assert.equal(fell.days, 0);
  assert.equal(fell.slips, 1);
  assert.equal(fell.fallLogs[0].xpPenalty, 0);
  assert.equal(fell.fallLogs[0].streakDurationMs, 0);
  assert.deepEqual(
    fell.checkedDates,
    beforeDates.filter((d) => d !== todayISO)
  );
});

test('custom icon inference maps social/junk habits and Day 9 triggers Red Flame unlock popup', () => {
  assert.equal(inferHabitIconFromTitle('No Snapchat streaks'), 'snapchat');
  assert.equal(inferHabitIconFromTitle('No Instagram Reels'), 'insta');
  assert.equal(inferHabitIconFromTitle('No Facebook'), 'fb');
  assert.equal(inferHabitIconFromTitle('No YouTube Shorts'), 'youtube');
  assert.equal(inferHabitIconFromTitle('No Netflix Binge'), 'netflix');
  assert.equal(inferHabitIconFromTitle('No Reddit scrolling'), 'reddit');
  assert.equal(inferHabitIconFromTitle('No Gambling apps'), 'dice');
  assert.equal(inferHabitIconFromTitle('No Junk Food'), 'junk-food');
  assert.equal(inferHabitIconFromTitle('NoFap'), 'flame');

  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const now = Date.now();
  const h = store.addHabit({
    title: 'Daily Focus Fire',
    note: '',
    icon: 'flame',
    colorId: 'sky-breeze',
    startedAtMs: now - 8 * MS_PER_DAY,
  })!;
  assert.equal(h.days, 8);
  useTimoraStore.setState({ celebrationQueue: [] });
  store.advanceDemoDay(h.id);
  const queue = useTimoraStore.getState().celebrationQueue;
  assert.ok(queue.some((c) => c.kind === 'habit' && c.isRedFlameUnlock === true));
});

test('achievements catalog has exactly 40 unique badges and evaluates live progress', () => {
  assert.equal(ACHIEVEMENTS.length, 40);
  const uniqueIds = new Set(ACHIEVEMENTS.map((a) => a.id));
  assert.equal(uniqueIds.size, 40);

  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const now = Date.now();
  const h1 = store.addHabit({
    title: 'NoFap',
    note: '',
    icon: 'flame',
    colorId: 'coral-blush',
    startedAtMs: now - 9 * MS_PER_DAY,
  })!;
  const h2 = store.addHabit({
    title: 'No Instagram Reels',
    note: '',
    icon: 'insta',
    colorId: 'lavender-silk',
    startedAtMs: now - 7 * MS_PER_DAY,
  })!;
  assert.ok(h1 && h2);
  const overall = computeOverallLevel(useTimoraStore.getState().habits);
  const res = evaluateAchievements({
    habits: useTimoraStore.getState().habits,
    totalXp: overall.totalXp,
    overallLevel: overall.level,
    fifthHighestDays: overall.fifthHighestDays,
    unlockedShopCount: 1,
  });
  const byId = new Map(res.items.map((i) => [i.id, i]));
  assert.equal(res.totalCount, 40);
  assert.equal(byId.get('first-step')?.unlocked, true);
  assert.equal(byId.get('week-one')?.unlocked, true);
  assert.equal(byId.get('lv1-9d')?.unlocked, true);
  assert.equal(byId.get('red-flame')?.unlocked, true);
  assert.equal(byId.get('scroll-breaker')?.unlocked, true);
  assert.equal(byId.get('collector-1')?.unlocked, true);
  assert.equal(byId.get('year-legend')?.unlocked, false);
});

test('XP shop unlocks cosmetics using spendable XP without lowering overall level', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const now = Date.now();
  store.addHabit({
    title: 'No Junk Food',
    note: '',
    icon: 'junk-food',
    colorId: 'apricot-milk',
    startedAtMs: now - 15 * MS_PER_DAY,
  });
  const overallBefore = computeOverallLevel(useTimoraStore.getState().habits);
  assert.ok(overallBefore.totalXp >= 200);

  const tooExpensive = store.unlockShopItem('crimson-legend', overallBefore.totalXp);
  assert.equal(tooExpensive.ok, false);
  assert.equal(tooExpensive.reason, 'insufficient_xp');

  const bought = store.unlockShopItem('aurora-mint', overallBefore.totalXp);
  assert.equal(bought.ok, true);
  assert.equal(useTimoraStore.getState().spentXp, 120);

  const dup = store.unlockShopItem('aurora-mint', overallBefore.totalXp);
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'owned');

  store.equipShopItem('aurora-mint', 'card');
  assert.equal(useTimoraStore.getState().equippedCardId, 'aurora-mint');

  const overallAfter = computeOverallLevel(useTimoraStore.getState().habits);
  assert.equal(overallAfter.level, overallBefore.level);
});

test('App Lock uses PBKDF2-SHA256, migrates legacy SHA-256, persists across updates & enforces progressive lockout', async () => {
  const cfg = await createAppLockConfig('4829', false);
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.kdf, CURRENT_PIN_KDF);
  assert.notEqual(cfg.pinHash, '4829');
  assert.equal(cfg.pinSalt.length, 32); // 16-byte random salt hex
  assert.equal(cfg.pinHash.length, 64); // 256-bit derived key hex
  assert.equal(await verifyPin('4829', cfg), true);
  assert.equal(await verifyPin('0000', cfg), false);

  // SEC-02: lock now persists across version updates
  assert.equal(
    shouldResetLockForVersion({ enabled: true, configuredVersionCode: 24 }, 25),
    false
  );
  assert.equal(
    shouldResetLockForVersion({ enabled: true }, 25),
    false
  );

  // Legacy single-round SHA-256 config verifies cleanly and upgrades to PBKDF2
  const legacySalt = 'abcdef1234567890abcdef12';
  const legacyBuf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`timora-lock:${legacySalt}:1357`)
  );
  const legacyHash = Array.from(new Uint8Array(legacyBuf), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  const legacyCfg = {
    enabled: true,
    biometricEnabled: false,
    pinSalt: legacySalt,
    pinHash: legacyHash,
    kdf: 'legacy-sha256' as const,
  };
  assert.equal(await verifyPin('1357', legacyCfg), true);
  assert.equal(await verifyPin('9999', legacyCfg), false);
  const upgraded = await upgradeAppLockConfigIfLegacy('1357', legacyCfg);
  assert.equal(upgraded.kdf, CURRENT_PIN_KDF);
  assert.equal(await verifyPin('1357', upgraded), true);

  // SEC-01 progressive lockout thresholds
  assert.equal(getPinLockoutDurationMs(4), 0);
  assert.equal(getPinLockoutDurationMs(5), 30_000);
  assert.equal(getPinLockoutDurationMs(9), 30_000);
  assert.equal(getPinLockoutDurationMs(10), 5 * 60_000);
  assert.equal(getPinLockoutDurationMs(15), 15 * 60_000);
});

test('Demo Sandbox Workspace stays completely isolated from real habits', () => {
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const real = store.addHabit({
    title: 'Real Habit',
    note: '',
    icon: 'coffee',
    colorId: 'mint-pop',
    startedAtMs: Date.now() - 3 * MS_PER_DAY,
  })!;
  assert.equal(useTimoraStore.getState().habits.length, 1);

  // Turn Demo Sandbox ON -> seeds isolated demoHabits without mutating real habits
  store.setDemoMode(true);
  const demoList = useTimoraStore.getState().demoHabits;
  assert.ok(demoList.length >= 3);
  store.advanceDemoDay(demoList[0].id);
  store.addHabit({
    title: 'Temp Sandbox Habit',
    note: '',
    icon: 'flame',
    colorId: 'sky-breeze',
  });
  store.clearAllHabits();
  assert.equal(useTimoraStore.getState().demoHabits.length, 0);
  // Real habits remain 100% untouched!
  assert.equal(useTimoraStore.getState().habits.length, 1);
  assert.equal(useTimoraStore.getState().habits[0].id, real.id);
  assert.equal(useTimoraStore.getState().habits[0].days, 3);

  // Turn Demo OFF -> clears sandbox cleanly
  store.setDemoMode(false);
  assert.equal(useTimoraStore.getState().demoHabits.length, 0);
  assert.equal(useTimoraStore.getState().habits.length, 1);
});

test('Batch 5 config hardening: preset colors, neutral icon fallback, NaN guards & archive XP preservation', () => {
  // BUG-39: every HABIT_PRESETS colorId must exist in PASTEL_COLORS
  const validColorIds = new Set(PASTEL_COLORS.map((c) => c.id));
  for (const preset of HABIT_PRESETS) {
    assert.ok(validColorIds.has(preset.colorId), `Invalid preset colorId "${preset.colorId}" on "${preset.title}"`);
  }

  // BUG-43: unknown icon ID falls back to neutral 'flame' instead of 'insta'
  assert.equal(getHabitIconOption('unknown-legacy-id' as Habit['icon']).id, 'flame');

  // BUG-41 & BUG-44: NaN inputs never crash or falsely grant Year Legend / Stage 10
  assert.equal(getEvolutionStageByNumber(Number.NaN).stage, 1);
  assert.equal(getEvolutionStageForLevel(Number.NaN).stage, 1);
  const nanLevel = getLevelInfo(Number.NaN);
  assert.equal(nanLevel.targetDays, 7);
  assert.equal(Number.isFinite(nanLevel.barRatio), true);
  assert.equal(Number.isFinite(nanLevel.daysLeft), true);

  const corruptHabit: Habit = {
    id: 'nan-1',
    title: 'Corrupt',
    note: '',
    icon: 'flame',
    colorId: 'sky-breeze',
    days: Number.NaN,
    bestDays: Number.NaN,
    slips: 0,
    createdAt: '2026-12-01',
    startedAtMs: Date.now(),
    fallLogs: [],
    checkedDates: [],
  };
  const corruptOverall = computeOverallLevel([corruptHabit]);
  assert.equal(Number.isFinite(corruptOverall.totalXp), true);
  assert.equal(corruptOverall.totalXp, 0);
  const corruptAch = evaluateAchievements({
    habits: [corruptHabit],
    totalXp: Number.NaN,
    overallLevel: Number.NaN,
    fifthHighestDays: Number.NaN,
    unlockedShopCount: 0,
  });
  assert.ok(corruptAch.items.every((a) => Number.isFinite(a.current) && Number.isFinite(a.progressPct)));

  // BUG-34: archiving preserves earned daily/milestone XP & unlocked lifetime badges alongside penalties
  const beaten: Habit = {
    id: 'arch-1',
    title: 'No Junk Food',
    note: '',
    icon: 'junk-food',
    colorId: 'soft-peach',
    days: 14,
    bestDays: 14,
    slips: 1,
    createdAt: '2026-12-01',
    startedAtMs: Date.now() - 14 * MS_PER_DAY,
    archived: false,
    fallLogs: [{ id: 'f1', atMs: Date.now() - 15 * MS_PER_DAY, lastedMs: MS_PER_DAY, reason: 'Craving', xpPenalty: 25 }],
    checkedDates: [],
  };
  const activeXp = computeOverallLevel([beaten]);
  const archivedXp = computeOverallLevel([{ ...beaten, archived: true }]);
  assert.equal(archivedXp.dailyXp, activeXp.dailyXp);
  assert.equal(archivedXp.milestoneXp, activeXp.milestoneXp);
  assert.equal(archivedXp.penaltyXp, activeXp.penaltyXp);
  assert.equal(archivedXp.totalXp, activeXp.totalXp);

  const archivedAch = evaluateAchievements({
    habits: [{ ...beaten, archived: true }],
    totalXp: archivedXp.totalXp,
    overallLevel: archivedXp.level,
    fifthHighestDays: 0,
    unlockedShopCount: 0,
  });
  assert.equal(archivedAch.items.find((a) => a.id === 'week-one')?.unlocked, true);
});

test('Batch 6 hardening: extreme timestamps, local dates, xpShop prototype/unknown guards & cloud meta restore', () => {
  // BUG-48: extreme atMs > 8.64e15 & invalid startedAtMs never throw RangeError
  const extreme = sanitizeHabitFromCloud('ext-1', {
    title: 'Extreme',
    days: 5,
    startedAtMs: 9e15,
    fallLogs: [{ id: 'bad', atMs: 9e15, reason: 'oops', xpPenalty: 10 }],
    checkedDates: null,
  });
  assert.equal(extreme.fallLogs.length, 0);
  assert.ok(extreme.startedAtMs <= Date.now());
  assert.ok(clampStartedAtMs(9e15, 0) <= Date.now());
  assert.match(toLocalISODate(Date.now()), /^\d{4}-\d{2}-\d{2}$/);

  // BUG-55: prototype keys return default theme; unknown shop IDs cannot be unlocked for free
  assert.equal(
    getProfileGlassTheme('constructor').accentDot,
    getProfileGlassTheme('sunset-flame').accentDot
  );
  assert.equal(getShopItemCost('non-existent-item'), null);

  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const invalidRes = store.unlockShopItem('non-existent-item', 9999);
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.reason, 'invalid_item');

  // BUG-49: applyCloudMeta restores XP Shop unlocks, spentXp, equipped items & pinned badge
  store.applyCloudMeta({
    unlockedShopIds: ['sunset-flame', 'aurora-mint', 'flame-keeper'],
    spentXp: 320,
    equippedCardId: 'aurora-mint',
    equippedTitleId: 'flame-keeper',
    pinnedAchievementId: 'week-one',
  });
  const after = useTimoraStore.getState();
  assert.ok(after.unlockedShopIds.includes('aurora-mint'));
  assert.equal(after.spentXp, 320);
  assert.equal(after.equippedCardId, 'aurora-mint');
  assert.equal(after.equippedTitleId, 'flame-keeper');
  assert.equal(after.pinnedAchievementId, 'week-one');
});

test('Batch 7 hardening: redacted pending deletes, clear-all race, equip kind check & updateHabit clamps', () => {
  // BUG-57: equipShopItem validates item kind; updateHabit rejects empty title & clamps 1970 start time
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const h = store.addHabit({
    title: 'No Soda',
    note: 'Stay hydrated',
    icon: 'soda',
    colorId: 'sky-breeze',
    startedAtMs: 1, // year 1970 -> must clamp to 10y max!
  })!;
  assert.ok(h.startedAtMs >= Date.now() - 10 * 365 * MS_PER_DAY - 5000);
  const edited = store.updateHabit(h.id, { title: '   ', note: 'x'.repeat(250), startedAtMs: 1 })!;
  assert.equal(edited.title, 'No Soda');
  assert.equal(edited.note.length, 200);
  assert.ok(edited.startedAtMs >= Date.now() - 10 * 365 * MS_PER_DAY - 5000);

  // equipShopItem rejects mismatched kind ('sunset-flame' is a card, not a title)
  store.equipShopItem('sunset-flame', 'title');
  assert.equal(useTimoraStore.getState().equippedTitleId, 'fresh-spark');

  // syncElapsedTimers skips real habits while demoMode === true
  store.setDemoMode(true);
  useTimoraStore.setState((s) => ({
    habits: s.habits.map((x) => (x.id === h.id ? { ...x, startedAtMs: Date.now() - 5 * MS_PER_DAY, days: 0 } : x)),
  }));
  assert.equal(store.syncElapsedTimers().length, 0);
  store.setDemoMode(false);

  // SEC-11 & BUG-60: in-memory storage mock verifies pending queue redacts deleted habits & survives clear-all race
  const mem = new Map<string, string>();
  const origLS = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: () => null,
    length: 0,
  };
  try {
    const uid = 'uid-test';
    const secretHabit: Habit = { ...h, title: 'PRIVATE_CONFESSION', note: 'SECRET_NOTE' };
    enqueuePendingDelete(uid, secretHabit, 5000);
    const rawDel = mem.get('timora-pending-uid-test') ?? '';
    assert.equal(rawDel.includes('PRIVATE_CONFESSION'), false);
    assert.equal(rawDel.includes('SECRET_NOTE'), false);
    assert.equal(readPendingQueue(uid).deletes[secretHabit.id].deletedAtMs, 5000);

    // Clear All at T=10000 then immediate upsert with lagging updatedAtMs=9999 -> must bump > 10000!
    enqueuePendingClearAll(uid, [secretHabit], 10_000);
    enqueuePendingUpsert(uid, { ...h, id: 'fresh-after-clear', updatedAtMs: 9_999 });
    const qAfter = readPendingQueue(uid);
    assert.ok((qAfter.upserts['fresh-after-clear'].updatedAtMs ?? 0) > 10_000);

    // Corrupted array deserialization & NaN loginNudge guard
    mem.set('timora-pending-bad', JSON.stringify({ upserts: [], deletes: [], clearedAllAtMs: 0 }));
    assert.deepEqual(readPendingQueue('bad').upserts, {});
    mem.set('timora-login-nudge-v1', JSON.stringify({ date: '2026-12-26', slot1Ms: null, slot2Ms: null, shownCount: 0, lastShownMs: 0 }));
    const delay = getNextLoginNudgeDelayMs(false);
    assert.ok(delay === null || Number.isFinite(delay));
  } finally {
    if (origLS === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
    else (globalThis as { localStorage?: unknown }).localStorage = origLS;
  }
});

test('Load Out feature: 21+21 phase math, presets integrity, and strict Admin Demo sandbox isolation', () => {
  // Feature flag must stay false until owner explicitly approves public release
  assert.equal(LOAD_OUT_PUBLIC_RELEASE, false);
  assert.equal(LOAD_OUT_PRESETS.length, 20);
  assert.equal(new Set(LOAD_OUT_PRESETS.map((p) => p.id)).size, 20);

  // Day 0..20 drain, Day 21 empty, Day 22..41 water fill, Day 42+ pure body
  const d0 = computeLoadOutPhase(0);
  assert.equal(d0.phase, 'drain');
  assert.equal(d0.badFillPct, 100);
  assert.equal(d0.waterFillPct, 0);

  const d10 = computeLoadOutPhase(10);
  assert.equal(d10.phase, 'drain');
  assert.equal(d10.badFillPct, 52);
  assert.equal(d10.waterFillPct, 0);

  const d21 = computeLoadOutPhase(21);
  assert.equal(d21.phase, 'cleared');
  assert.equal(d21.badFillPct, 0);
  assert.equal(d21.waterFillPct, 0);

  const d22 = computeLoadOutPhase(22);
  assert.equal(d22.phase, 'water');
  assert.equal(d22.badFillPct, 0);
  assert.equal(d22.waterFillPct, 5);

  const d32 = computeLoadOutPhase(32);
  assert.equal(d32.phase, 'water');
  assert.equal(d32.waterFillPct, 52);

  const d42 = computeLoadOutPhase(42);
  assert.equal(d42.phase, 'pure');
  assert.equal(d42.waterFillPct, 100);

  const d60 = computeLoadOutPhase(60);
  assert.equal(d60.phase, 'pure');
  assert.equal(d60.waterFillPct, 100);

  // Malformed days safely clamp to Day 0 drain
  assert.equal(computeLoadOutPhase(Number.NaN).phase, 'drain');
  assert.equal(computeLoadOutPhase(-5).safeDays, 0);

  // Sandbox isolation: real habits remain untouched, disabling demo mode wipes demoLoadOutHabits
  const store = useTimoraStore.getState();
  store.resetLocalAccountSession();
  const realHabit = store.addHabit({
    title: 'No Late Coffee',
    note: '',
    icon: 'coffee',
    colorId: 'sky-breeze',
  })!;
  assert.equal(useTimoraStore.getState().demoLoadOutHabits.length, 0);

  store.setDemoMode(true);
  assert.equal(useTimoraStore.getState().demoLoadOutHabits.length, 4);
  const added = store.addDemoLoadOut('gaming');
  assert.equal(added.days, 0);
  store.advanceDemoLoadOutDays(added.id, 21);
  assert.equal(
    useTimoraStore.getState().demoLoadOutHabits.find((x) => x.id === added.id)?.days,
    21
  );
  const prevNonce = useTimoraStore
    .getState()
    .demoLoadOutHabits.find((x) => x.id === added.id)!.dropAnimNonce;
  store.resetDemoLoadOutFall(added.id);
  const afterFall = useTimoraStore
    .getState()
    .demoLoadOutHabits.find((x) => x.id === added.id)!;
  assert.equal(afterFall.days, 0);
  assert.equal(afterFall.dropAnimNonce, prevNonce + 1);

  // Real habits list is completely isolated
  assert.equal(useTimoraStore.getState().habits.length, 1);
  assert.equal(useTimoraStore.getState().habits[0].id, realHabit.id);

  store.setDemoMode(false);
  assert.equal(useTimoraStore.getState().demoLoadOutHabits.length, 0);
  assert.equal(useTimoraStore.getState().habits.length, 1);
});
