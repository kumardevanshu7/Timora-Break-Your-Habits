export type MascotVariant =
  | 'happy'
  | 'sleepy'
  | 'proud'
  | 'hanging'
  | 'cheer'
  | 'comfort'
  | 'zen'
  | 'focused'
  | 'saiyan'
  | 'ssj2'
  | 'ssj3'
  | 'ssjBlue'
  | 'ssjRose'
  | 'empty'
  | 'archiveEmpty'
  | 'delete'
  | 'allDone'
  | 'reminder'
  | 'rateUs';

export type SaiyanForm = 'none' | 'ssj1' | 'ssj2' | 'ssj3' | 'blue' | 'rose';

export type HabitIconId =
  // Social & Media (12)
  | 'insta'
  | 'snapchat'
  | 'fb'
  | 'youtube'
  | 'tiktok'
  | 'x-twitter'
  | 'reddit'
  | 'whatsapp'
  | 'discord'
  | 'telegram'
  | 'netflix'
  | 'twitch'
  // Food & Drink (12)
  | 'junk-food'
  | 'pizza'
  | 'candy-off'
  | 'cookie'
  | 'ice-cream'
  | 'soda'
  | 'coffee'
  | 'wine-off'
  | 'beer-off'
  | 'meat-off'
  | 'bottle-off'
  | 'lollipop-off'
  // Habits & Vices (12)
  | 'smartphone-off'
  | 'flame'
  | 'cigarette-off'
  | 'pill-off'
  | 'dice'
  | 'eye-off'
  | 'cash-off'
  | 'shopping-bag'
  | 'tv'
  | 'gamepad-2'
  | 'alarm-clock'
  | 'ban'
  // Mind & Focus (12)
  | 'clock'
  | 'moon'
  | 'brain'
  | 'heart'
  | 'leaf'
  | 'droplets'
  | 'sparkles'
  | 'shield'
  | 'sun'
  | 'book-open'
  | 'headphones'
  | 'zap';

export interface FallLogEntry {
  id: string;
  atMs: number;
  dateISO: string;
  streakDaysBefore: number;
  streakDurationMs: number;
  reason: string;
  xpPenalty: number;
}

export interface Habit {
  id: string;
  title: string;
  note: string;
  icon: HabitIconId;
  colorId: string;
  /** Cumulative clean days achieved so far (auto-computed every 24h from startedAtMs!) */
  days: number;
  /** Exact Unix ms timestamp when the current clean quit timer started */
  startedAtMs: number;
  /** History of falls/relapses with written reason & XP penalty */
  fallLogs: FallLogEntry[];
  /** ISO date strings (YYYY-MM-DD) when clean days completed */
  checkedDates: string[];
  /** Number of slips/falls recorded */
  slips: number;
  /** Best cumulative days ever reached */
  bestDays: number;
  /** ISO date when habit was created */
  createdAt: string;
  /** True when moved to Archived tab */
  archived?: boolean;
  /** Unix ms timestamp when habit was archived (freezes quit timer until unarchived) */
  archivedAtMs?: number | null;
  /** Last local modification Unix ms timestamp (conflict-safe cloud merge) */
  updatedAtMs?: number;
  /** Soft-delete tombstone Unix ms timestamp for cross-device deletion sync */
  deletedAtMs?: number | null;
  /** Demo simulated day offset */
  lastSimulatedDate?: string;
}

export interface LevelInfo {
  index: number;
  label: string;
  shortLabel: string;
  targetDays: number;
  prevTargetDays: number;
  addedDays: number;
  isSuperSaiyan: boolean;
  barRatio: number;
  segmentRatio: number;
  daysLeft: number;
  nextTargetDays: number | null;
  tagline: string;
}

export type ActiveTab = 'today' | 'streak' | 'calendar' | 'account' | 'settings';

export type FilterMode = 'all' | 'pending' | 'done' | 'saiyan' | 'archived';

export interface CelebrationPayload {
  habitId: string;
  habitTitle: string;
  colorHex: string;
  newDays: number;
  previousDays: number;
  level: LevelInfo;
  isSuperSaiyanUnlock: boolean;
  kind?: 'habit' | 'overall';
  overallLevel?: number;
  overallTargetDays?: number;
  isEvolutionStageUnlock?: boolean;
  isRedFlameUnlock?: boolean;
  saiyanForm?: SaiyanForm;
}
