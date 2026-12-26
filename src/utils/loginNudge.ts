import { format } from 'date-fns';

const STORAGE_KEY = 'timora-login-nudge-v1';
const MIN_GAP_MS = 5 * 60 * 60 * 1000; // 5 hours strict minimum between 1st and 2nd popup
const MAX_GAP_MS = 6 * 60 * 60 * 1000; // 5-6 hours spacing
const MAX_PER_DAY = 2;

export interface LoginNudgeState {
  date: string;
  slot1Ms: number;
  slot2Ms: number;
  shownCount: number;
  lastShownMs: number;
}

function getLocalDateKey(nowMs: number): string {
  return format(new Date(nowMs), 'yyyy-MM-dd');
}

function createDailySchedule(nowMs: number, rng = Math.random): LoginNudgeState {
  const d = new Date(nowMs);
  const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  // Random morning/midday window (09:00 -> 13:00), or shortly after open if already later
  const nineAm = startOfDay + 9 * 60 * 60 * 1000;
  const onePm = startOfDay + 13 * 60 * 60 * 1000;
  const randomSlot1 = nineAm + Math.floor(rng() * (onePm - nineAm));
  const slot1Ms = nowMs > randomSlot1 ? nowMs + 45_000 : randomSlot1;
  const gapMs = MIN_GAP_MS + Math.floor(rng() * (MAX_GAP_MS - MIN_GAP_MS));
  const slot2Ms = slot1Ms + gapMs;

  return {
    date: getLocalDateKey(nowMs),
    slot1Ms,
    slot2Ms,
    shownCount: 0,
    lastShownMs: 0,
  };
}

function readState(nowMs: number): LoginNudgeState {
  const today = getLocalDateKey(nowMs);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoginNudgeState>;
      if (
        parsed.date === today &&
        typeof parsed.slot1Ms === 'number' &&
        Number.isFinite(parsed.slot1Ms) &&
        typeof parsed.slot2Ms === 'number' &&
        Number.isFinite(parsed.slot2Ms) &&
        typeof parsed.shownCount === 'number' &&
        Number.isFinite(parsed.shownCount) &&
        parsed.shownCount >= 0 &&
        typeof parsed.lastShownMs === 'number' &&
        Number.isFinite(parsed.lastShownMs) &&
        parsed.lastShownMs >= 0
      ) {
        return parsed as LoginNudgeState;
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createDailySchedule(nowMs);
  writeState(fresh);
  return fresh;
}

function writeState(state: LoginNudgeState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

/**
 * Pure check for whether the login reminder popup should appear right now.
 * Enforces max 2 popups per calendar day and strictly >= 5 hours between popups.
 */
export function shouldShowLoginNudgePure(
  state: LoginNudgeState,
  nowMs: number,
  isSignedIn: boolean
): boolean {
  if (isSignedIn) return false;
  if (state.shownCount >= MAX_PER_DAY) return false;

  if (state.shownCount === 0) {
    return nowMs >= state.slot1Ms;
  }

  // Second daily popup: strictly at least 5 hours after the first shown popup
  return nowMs >= Math.max(state.slot2Ms, state.lastShownMs + MIN_GAP_MS);
}

export function shouldShowLoginNudgeNow(isSignedIn: boolean, nowMs = Date.now()): boolean {
  if (isSignedIn) return false;
  const state = readState(nowMs);
  return shouldShowLoginNudgePure(state, nowMs, isSignedIn);
}

export function markLoginNudgeShown(nowMs = Date.now()): void {
  const state = readState(nowMs);
  const next: LoginNudgeState = {
    ...state,
    shownCount: Math.min(MAX_PER_DAY, state.shownCount + 1),
    lastShownMs: nowMs,
  };
  // Push slot2 at least 5-6 hours after actual first display time
  if (next.shownCount === 1) {
    const gap = MIN_GAP_MS + Math.floor(Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
    next.slot2Ms = nowMs + gap;
  }
  writeState(next);
}

export function getNextLoginNudgeDelayMs(isSignedIn: boolean, nowMs = Date.now()): number | null {
  if (isSignedIn) return null;
  const state = readState(nowMs);
  if (state.shownCount >= MAX_PER_DAY) return null;
  const target =
    state.shownCount === 0
      ? state.slot1Ms
      : Math.max(state.slot2Ms, state.lastShownMs + MIN_GAP_MS);
  return Math.max(0, target - nowMs);
}

export function resetLoginNudge(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
