import type { HabitIconId } from '../types';
import { assetUrl } from '../utils/assetUrl';

export type HabitIconCategory = 'all' | 'social' | 'food' | 'habits' | 'mind';

export interface HabitIconCategoryOption {
  id: HabitIconCategory;
  label: string;
}

export const HABIT_ICON_CATEGORIES: HabitIconCategoryOption[] = [
  { id: 'all', label: 'All' },
  { id: 'social', label: 'Social' },
  { id: 'food', label: 'Food' },
  { id: 'habits', label: 'Habits' },
  { id: 'mind', label: 'Mind' },
];

export interface HabitIconOption {
  id: HabitIconId;
  label: string;
  category: Exclude<HabitIconCategory, 'all'>;
  /** Alternate custom PNG shown once streak hits Day 9+ (used by flame -> red flame) */
  redFlameSrc?: string;
}

/**
 * 48 uniform MIT-licensed Tabler vector icons (6×8 in All, 6×2 in each category tab).
 * Keeps all 28 legacy IDs for full backwards compatibility with saved habits & Firestore docs.
 */
export const HABIT_ICONS: HabitIconOption[] = [
  // Social & Media (12 — 2 exact rows)
  { id: 'insta', label: 'Instagram', category: 'social' },
  { id: 'snapchat', label: 'Snapchat', category: 'social' },
  { id: 'fb', label: 'Facebook', category: 'social' },
  { id: 'youtube', label: 'YouTube', category: 'social' },
  { id: 'tiktok', label: 'TikTok', category: 'social' },
  { id: 'x-twitter', label: 'X / Twitter', category: 'social' },
  { id: 'reddit', label: 'Reddit', category: 'social' },
  { id: 'whatsapp', label: 'WhatsApp', category: 'social' },
  { id: 'discord', label: 'Discord', category: 'social' },
  { id: 'telegram', label: 'Telegram', category: 'social' },
  { id: 'netflix', label: 'Netflix', category: 'social' },
  { id: 'twitch', label: 'Twitch', category: 'social' },

  // Food & Drink (12 — 2 exact rows)
  { id: 'junk-food', label: 'Junk Food', category: 'food' },
  { id: 'pizza', label: 'Pizza', category: 'food' },
  { id: 'candy-off', label: 'Sugar', category: 'food' },
  { id: 'lollipop-off', label: 'Sweets', category: 'food' },
  { id: 'cookie', label: 'Snacks', category: 'food' },
  { id: 'ice-cream', label: 'Dessert', category: 'food' },
  { id: 'soda', label: 'Soda', category: 'food' },
  { id: 'coffee', label: 'Caffeine', category: 'food' },
  { id: 'wine-off', label: 'Alcohol', category: 'food' },
  { id: 'beer-off', label: 'Beer', category: 'food' },
  { id: 'bottle-off', label: 'Drinks', category: 'food' },
  { id: 'meat-off', label: 'Meat', category: 'food' },

  // Habits & Vices (12 — 2 exact rows)
  { id: 'smartphone-off', label: 'Phone', category: 'habits' },
  { id: 'flame', label: 'Fire', category: 'habits', redFlameSrc: assetUrl('icons/flame.png') },
  { id: 'cigarette-off', label: 'Smoking', category: 'habits' },
  { id: 'pill-off', label: 'Pills', category: 'habits' },
  { id: 'dice', label: 'Gambling', category: 'habits' },
  { id: 'eye-off', label: 'Adult Sites', category: 'habits' },
  { id: 'cash-off', label: 'Spending', category: 'habits' },
  { id: 'shopping-bag', label: 'Shopping', category: 'habits' },
  { id: 'tv', label: 'Binge TV', category: 'habits' },
  { id: 'gamepad-2', label: 'Gaming', category: 'habits' },
  { id: 'alarm-clock', label: 'Snooze', category: 'habits' },
  { id: 'ban', label: 'Quit', category: 'habits' },

  // Mind & Focus (12 — 2 exact rows)
  { id: 'clock', label: 'Time', category: 'mind' },
  { id: 'moon', label: 'Late Sleep', category: 'mind' },
  { id: 'brain', label: 'Overthink', category: 'mind' },
  { id: 'heart', label: 'Self Care', category: 'mind' },
  { id: 'leaf', label: 'Calm', category: 'mind' },
  { id: 'droplets', label: 'Reset', category: 'mind' },
  { id: 'sparkles', label: 'Glow', category: 'mind' },
  { id: 'shield', label: 'Focus', category: 'mind' },
  { id: 'sun', label: 'Morning', category: 'mind' },
  { id: 'book-open', label: 'Read', category: 'mind' },
  { id: 'headphones', label: 'Audio', category: 'mind' },
  { id: 'zap', label: 'Energy', category: 'mind' },
];

const FALLBACK_ICON: HabitIconOption =
  HABIT_ICONS.find((i) => i.id === 'flame') ?? HABIT_ICONS[0];

export function getHabitIconOption(iconId: HabitIconId): HabitIconOption {
  return HABIT_ICONS.find((i) => i.id === iconId) ?? FALLBACK_ICON;
}

/** Smart icon selector for newly typed habit titles during onboarding. */
export function inferHabitIconFromTitle(title: string): HabitIconId {
  const s = title.toLowerCase();
  if (/snapchat|\bsnap\b/.test(s)) return 'snapchat';
  if (/instagram|\binsta\b|\breels\b/.test(s)) return 'insta';
  if (/facebook|\bfb\b/.test(s)) return 'fb';
  if (/youtube|\byt\b|shorts/.test(s)) return 'youtube';
  if (/tiktok/.test(s)) return 'tiktok';
  if (/twitter|\bx\.com\b|\btweet/.test(s)) return 'x-twitter';
  if (/reddit/.test(s)) return 'reddit';
  if (/whatsapp/.test(s)) return 'whatsapp';
  if (/discord/.test(s)) return 'discord';
  if (/telegram/.test(s)) return 'telegram';
  if (/netflix|prime video|hotstar|\bott\b/.test(s)) return 'netflix';
  if (/twitch|stream/.test(s)) return 'twitch';
  if (/junk\s*food|fast\s*food|burger|fries|mcdonald|kfc/.test(s)) return 'junk-food';
  if (/pizza/.test(s)) return 'pizza';
  if (/cookie|biscuit|chip/.test(s)) return 'cookie';
  if (/ice\s*cream|dessert|gelato/.test(s)) return 'ice-cream';
  if (/soda|\bcolas?\b|cold\s*drink|soft\s*drink|pepsi|energy\s*drink/.test(s)) return 'soda';
  if (/sugar|sweet|candy|chocolate/.test(s)) return 'candy-off';
  if (/coffee|caffeine|\btea\b|\bchai\b/.test(s)) return 'coffee';
  if (/beer/.test(s)) return 'beer-off';
  if (/alcohol|drink|wine|whisky|vodka/.test(s)) return 'wine-off';
  if (/smok|cigar|vape|nicotin|gutka|tobacco/.test(s)) return 'cigarette-off';
  if (/gambl|betting|casino|poker|ludo/.test(s)) return 'dice';
  if (/porn|adult|nsfw/.test(s)) return 'eye-off';
  if (/spend|impulse|amazon|shopping/.test(s)) return 'shopping-bag';
  if (/game|gaming|bgmi|pubg|valorant/.test(s)) return 'gamepad-2';
  if (/doomscroll|scroll|\b(smart|i)?phones?\b/.test(s)) return 'smartphone-off';
  if (/snooze|alarm|wake/.test(s)) return 'alarm-clock';
  if (/sleep|late\s*night/.test(s)) return 'moon';
  return 'flame';
}

export const HABIT_PRESETS: Array<{
  title: string;
  icon: HabitIconId;
  colorId: string;
  note: string;
}> = [
  {
    title: 'No Doomscrolling',
    icon: 'smartphone-off',
    colorId: 'sky-breeze',
    note: 'Reclaim calm mornings without endless feeds.',
  },
  {
    title: 'No Sugar',
    icon: 'candy-off',
    colorId: 'coral-blush',
    note: 'Steady energy, clearer skin, better mood.',
  },
  {
    title: 'No Instagram Reels',
    icon: 'insta',
    colorId: 'lavender-silk',
    note: 'Spend time living, not endlessly scrolling.',
  },
  {
    title: 'No Snapchat Streaks',
    icon: 'snapchat',
    colorId: 'butter-yellow',
    note: 'Real friendships over artificial streaks.',
  },
  {
    title: 'No Facebook',
    icon: 'fb',
    colorId: 'cloud-blue',
    note: 'Protect attention and mental peace.',
  },
  {
    title: 'No Junk Food',
    icon: 'junk-food',
    colorId: 'apricot-milk',
    note: 'Fuel my body like I respect it.',
  },
  {
    title: 'No YouTube Shorts',
    icon: 'youtube',
    colorId: 'coral-blush',
    note: 'Watch intentionally, never on autopilot.',
  },
  {
    title: 'No Netflix Binge',
    icon: 'netflix',
    colorId: 'soft-peach',
    note: 'One episode at a time, sleep on schedule.',
  },
  {
    title: 'No Snooze Button',
    icon: 'alarm-clock',
    colorId: 'butter-yellow',
    note: 'Feet on the floor on the first alarm.',
  },
  {
    title: 'No Smoking',
    icon: 'cigarette-off',
    colorId: 'mint-pop',
    note: 'Every clean breath heals my lungs.',
  },
];
