import assert from 'node:assert/strict';
import test from 'node:test';
import { XP_PER_CLEAN_DAY } from '../src/config/overallLevels.ts';
import type { Habit } from '../src/types.ts';
import { MS_PER_DAY } from '../src/utils/timer.ts';
import {
  WEEKLY_RECAP_STORAGE_KEY,
  buildWeeklyRecap,
  getPreviousCompleteWeekStart,
  isWeeklyRecapAutoOpenDay,
  markRecapWeekShown,
  shouldAutoOpenWeeklyRecap,
} from '../src/utils/weeklyRecap.ts';

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: overrides.id ?? 'h1',
    title: overrides.title ?? 'No Sugar',
    note: overrides.note ?? '',
    icon: overrides.icon ?? 'candy-off',
    colorId: overrides.colorId ?? 'mint-pop',
    days: overrides.days ?? 0, // Intentionally misleading — weeklyRecap must IGNORE habit.days!
    startedAtMs: overrides.startedAtMs ?? new Date(2026, 11, 1, 9, 0, 0).getTime(),
    fallLogs: overrides.fallLogs ?? [],
    checkedDates: overrides.checkedDates ?? [],
    slips: overrides.slips ?? 0,
    bestDays: overrides.bestDays ?? 0,
    createdAt: overrides.createdAt ?? '2026-12-01',
    archived: overrides.archived ?? false,
    archivedAtMs: overrides.archivedAtMs ?? null,
  };
}

test('buildWeeklyRecap handles no habits and mid-week creation without using habit.days', () => {
  const monDec21 = new Date(2026, 11, 21, 0, 0, 0);
  const monDec28 = new Date(2026, 11, 28, 9, 0, 0);

  const empty = buildWeeklyRecap([], monDec21, monDec28);
  assert.equal(empty.cleanDays, 0);
  assert.equal(empty.slips, 0);
  assert.equal(empty.bestHabit, null);
  assert.equal(empty.hasActivity, false);
  assert.ok(empty.perDay.every((d) => d.status === 'none'));

  // Habit created Thursday Dec 24 at 10:00 -> Mon..Wed none, Thu..Sun clean (4 days)
  const midWeek = makeHabit({
    id: 'mid',
    days: 99, // must be ignored!
    startedAtMs: new Date(2026, 11, 24, 10, 0, 0).getTime(),
  });
  const recap = buildWeeklyRecap([midWeek], monDec21, monDec28);
  assert.equal(recap.cleanDays, 4);
  assert.equal(recap.xpFromDays, 4 * XP_PER_CLEAN_DAY);
  assert.deepEqual(
    recap.perDay.map((d) => d.status),
    ['none', 'none', 'none', 'clean', 'clean', 'clean', 'clean']
  );
  assert.equal(recap.mascotVariant, 'cheer');
  assert.equal(recap.message, 'A fully clean week. Brilliant!');
});

test('buildWeeklyRecap handles two slips in one day, Sunday 23:59 vs Monday 00:01 boundaries', () => {
  const monDec21 = new Date(2026, 11, 21, 0, 0, 0);
  const monDec28 = new Date(2026, 11, 28, 9, 0, 0);

  const wedSlip1 = new Date(2026, 11, 23, 9, 0, 0).getTime();
  const wedSlip2 = new Date(2026, 11, 23, 18, 0, 0).getTime();
  const sunLateSlip = new Date(2026, 11, 27, 23, 59, 0).getTime();
  const monEarlySlip = new Date(2026, 11, 28, 0, 1, 0).getTime();

  const habit = makeHabit({
    id: 'h-slips',
    startedAtMs: monEarlySlip,
    fallLogs: [
      {
        id: 'l-mon-next',
        atMs: monEarlySlip,
        dateISO: '2026-12-28',
        streakDaysBefore: 0,
        streakDurationMs: 2 * 60 * 1000,
        reason: 'Private note must never leak',
        xpPenalty: 20,
      },
      {
        id: 'l-sun',
        atMs: sunLateSlip,
        dateISO: '2026-12-27',
        streakDaysBefore: 4,
        streakDurationMs: sunLateSlip - wedSlip2,
        reason: 'Late craving',
        xpPenalty: 40,
      },
      {
        id: 'l-wed-2',
        atMs: wedSlip2,
        dateISO: '2026-12-23',
        streakDaysBefore: 0,
        streakDurationMs: wedSlip2 - wedSlip1,
        reason: 'Second slip',
        xpPenalty: 20,
      },
      {
        id: 'l-wed-1',
        atMs: wedSlip1,
        dateISO: '2026-12-23',
        streakDaysBefore: 5,
        streakDurationMs: 5 * MS_PER_DAY,
        reason: 'First slip',
        xpPenalty: 45,
      },
    ],
  });

  const recap = buildWeeklyRecap([habit], monDec21, monDec28);
  // 2 slips on Wed + 1 slip on Sun 23:59 = 3 slips (Mon 00:01 excluded!)
  assert.equal(recap.slips, 3);
  assert.equal(recap.mascotVariant, 'comfort');
  // Mon, Tue, Thu, Fri, Sat = 5 clean days; Wed & Sun = slip
  assert.equal(recap.cleanDays, 5);
  assert.deepEqual(
    recap.perDay.map((d) => d.status),
    ['clean', 'clean', 'slip', 'clean', 'clean', 'clean', 'slip']
  );
  // Never uses harsh wording
  assert.equal(/failed|lost/i.test(recap.message), false);

  // Separate check: slip ONLY on next Monday 00:01 leaves Sunday clean!
  const nextMonHabit = makeHabit({
    id: 'h-next-mon',
    startedAtMs: monEarlySlip,
    fallLogs: [
      {
        id: 'l-only-mon',
        atMs: monEarlySlip,
        dateISO: '2026-12-28',
        streakDaysBefore: 10,
        streakDurationMs: 10 * MS_PER_DAY,
        reason: 'After midnight',
        xpPenalty: 70,
      },
    ],
  });
  const cleanWeek = buildWeeklyRecap([nextMonHabit], monDec21, monDec28);
  assert.equal(cleanWeek.slips, 0);
  assert.equal(cleanWeek.cleanDays, 7);
  assert.equal(cleanWeek.perDay[6].status, 'clean');
});

test('buildWeeklyRecap respects archived habits, tie-breaking, privacy, and year boundary', () => {
  // Friday Jan 1, 2027 -> previous complete week is Mon Dec 21..Sun Dec 27, 2026
  const friJan1 = new Date(2027, 0, 1, 10, 0, 0);
  const sunDec27 = new Date(2026, 11, 27, 22, 0, 0);
  assert.equal(isWeeklyRecapAutoOpenDay(sunDec27), false);
  assert.equal(isWeeklyRecapAutoOpenDay(friJan1), true);
  assert.equal(getPreviousCompleteWeekStart(friJan1).getFullYear(), 2026);
  assert.equal(getPreviousCompleteWeekStart(friJan1).getMonth(), 11);
  assert.equal(getPreviousCompleteWeekStart(friJan1).getDate(), 21);

  // Year-crossing week: Mon Dec 28, 2026 – Sun Jan 3, 2027 (checked on Mon Jan 4, 2027)
  const monJan4 = new Date(2027, 0, 4, 8, 0, 0);
  const wsCross = getPreviousCompleteWeekStart(monJan4);
  assert.equal(wsCross.getFullYear(), 2026);
  assert.equal(wsCross.getDate(), 28);

  const archived = makeHabit({
    id: 'arch',
    title: 'Old Habit',
    startedAtMs: new Date(2026, 11, 28, 8, 0, 0).getTime(),
    archived: true,
    archivedAtMs: new Date(2026, 11, 29, 20, 0, 0).getTime(), // only Mon & Tue
  });
  const privateTieA = makeHabit({
    id: 'priv-long',
    title: 'NoFap',
    startedAtMs: new Date(2026, 10, 1, 0, 0, 0).getTime(),
  });
  const pubTieB = makeHabit({
    id: 'pub-short',
    title: 'No Soda',
    startedAtMs: new Date(2026, 11, 20, 0, 0, 0).getTime(),
  });

  const cross = buildWeeklyRecap([archived, pubTieB, privateTieA], wsCross, monJan4);
  assert.equal(cross.dateRangeLabel, 'Dec 28, 2026 – Jan 3, 2027');
  assert.equal(cross.cleanDays, 2 + 7 + 7);
  // Tie of 7 clean days -> longer streak (privateTieA) wins and is flagged private!
  assert.equal(cross.bestHabit?.id, 'priv-long');
  assert.equal(cross.bestHabit?.isPrivate, true);
});

test('shouldAutoOpenWeeklyRecap runs strictly once per week per scope and skips Sunday', () => {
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
    const h = makeHabit({ startedAtMs: new Date(2026, 11, 1, 0, 0, 0).getTime() });
    const mon = new Date(2026, 11, 28, 9, 0, 0);
    const sun = new Date(2026, 11, 27, 23, 0, 0);

    // Sunday never auto-opens
    assert.equal(shouldAutoOpenWeeklyRecap([h], sun, 'u1'), null);

    // First open on Monday opens previous week (Dec 21)
    const first = shouldAutoOpenWeeklyRecap([h], mon, 'u1');
    assert.ok(first);
    assert.equal(first.weekStartISO, '2026-12-21');

    // Mark shown -> reopening does NOT auto-open again for u1, still opens for u2
    assert.equal(markRecapWeekShown(first.weekStartISO, 'u1'), true);
    assert.ok(mem.get(WEEKLY_RECAP_STORAGE_KEY)?.includes('2026-12-21'));
    assert.equal(shouldAutoOpenWeeklyRecap([h], mon, 'u1'), null);
    assert.ok(shouldAutoOpenWeeklyRecap([h], mon, 'u2'));
  } finally {
    if (origLS === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
    else (globalThis as { localStorage?: unknown }).localStorage = origLS;
  }
});
