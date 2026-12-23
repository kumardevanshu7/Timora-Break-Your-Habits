import {
  AlarmClock,
  Ban,
  BookOpen,
  Brain,
  CandyOff,
  CigaretteOff,
  Clock,
  Coffee,
  Droplets,
  Flame,
  Gamepad2,
  Headphones,
  Heart,
  Leaf,
  Moon,
  Pizza,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Tv,
  WineOff,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { HabitIconId } from '../types';

export interface HabitIconOption {
  id: HabitIconId;
  label: string;
  Icon: LucideIcon;
  /** Optional custom PNG icon inside public/icons/ */
  imageSrc?: string;
  /** Alternate custom PNG shown once streak hits Day 9+ (used by flame -> red flame) */
  redFlameSrc?: string;
}

export const HABIT_ICONS: HabitIconOption[] = [
  { id: 'smartphone-off', label: 'Phone', Icon: Smartphone },
  { id: 'flame', label: 'Fire', Icon: Flame, redFlameSrc: '/icons/flame.png' },
  { id: 'snapchat', label: 'Snapchat', Icon: Smartphone, imageSrc: '/icons/snapchat.png' },
  { id: 'insta', label: 'Instagram', Icon: Smartphone, imageSrc: '/icons/insta.png' },
  { id: 'fb', label: 'Facebook', Icon: Smartphone, imageSrc: '/icons/fb.png' },
  { id: 'junk-food', label: 'Junk Food', Icon: Pizza, imageSrc: '/icons/junk-food.png' },
  { id: 'candy-off', label: 'Sugar', Icon: CandyOff },
  { id: 'pizza', label: 'Pizza', Icon: Pizza },
  { id: 'cigarette-off', label: 'Smoking', Icon: CigaretteOff },
  { id: 'wine-off', label: 'Alcohol', Icon: WineOff },
  { id: 'coffee', label: 'Caffeine', Icon: Coffee },
  { id: 'tv', label: 'Binge TV', Icon: Tv },
  { id: 'gamepad-2', label: 'Gaming', Icon: Gamepad2 },
  { id: 'shopping-bag', label: 'Impulse', Icon: ShoppingBag },
  { id: 'alarm-clock', label: 'Snooze', Icon: AlarmClock },
  { id: 'moon', label: 'Late Sleep', Icon: Moon },
  { id: 'ban', label: 'Quit', Icon: Ban },
  { id: 'brain', label: 'Overthink', Icon: Brain },
  { id: 'heart', label: 'Self Care', Icon: Heart },
  { id: 'leaf', label: 'Calm', Icon: Leaf },
  { id: 'droplets', label: 'Reset', Icon: Droplets },
  { id: 'sparkles', label: 'Glow', Icon: Sparkles },
  { id: 'shield', label: 'Focus', Icon: Shield },
  { id: 'sun', label: 'Morning', Icon: Sun },
  { id: 'book-open', label: 'Read', Icon: BookOpen },
  { id: 'headphones', label: 'Music', Icon: Headphones },
  { id: 'zap', label: 'Energy', Icon: Zap },
  { id: 'clock', label: 'Time', Icon: Clock },
];

export function getHabitIconOption(iconId: HabitIconId): HabitIconOption {
  return HABIT_ICONS.find((i) => i.id === iconId) ?? HABIT_ICONS[0];
}

export function getHabitIcon(iconId: HabitIconId): LucideIcon {
  return HABIT_ICONS.find((i) => i.id === iconId)?.Icon ?? Sparkles;
}

/** Smart icon selector for newly typed habit titles during onboarding. */
export function inferHabitIconFromTitle(title: string): HabitIconId {
  const s = title.toLowerCase();
  if (/snapchat|\bsnap\b/.test(s)) return 'snapchat';
  if (/instagram|\binsta\b|\breels\b/.test(s)) return 'insta';
  if (/facebook|\bfb\b/.test(s)) return 'fb';
  if (/junk\s*food|fast\s*food|burger|fries|pizza/.test(s)) return 'junk-food';
  if (/sugar|sweet|candy|soda/.test(s)) return 'candy-off';
  if (/smok|cigar|vape|nicotin/.test(s)) return 'cigarette-off';
  if (/alcohol|drink|beer|wine/.test(s)) return 'wine-off';
  if (/doomscroll|scroll|phone/.test(s)) return 'smartphone-off';
  if (/snooze|alarm|wake/.test(s)) return 'alarm-clock';
  if (/coffee|caffeine/.test(s)) return 'coffee';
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
    title: 'No Late-Night Reels',
    icon: 'moon',
    colorId: 'lavender-silk',
    note: 'Phone away 45 min before sleep.',
  },
  {
    title: 'No Junk Food',
    icon: 'junk-food',
    colorId: 'apricot-milk',
    note: 'Fuel my body like I respect it.',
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
