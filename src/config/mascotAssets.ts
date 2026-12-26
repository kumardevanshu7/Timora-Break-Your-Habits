import type { MascotVariant, SaiyanForm } from '../types';
import { assetUrl } from '../utils/assetUrl';

/**
 * All 19 custom true-alpha transparent PNG flame mascots are live!
 * Files live in `public/mascot/`.
 */
export const USE_IMAGE_ASSETS = true;

export const MASCOT_ASSET_FILES: Record<MascotVariant, string> = {
  happy: assetUrl('mascot/flame-happy.png'),
  sleepy: assetUrl('mascot/flame-sleepy.png'),
  proud: assetUrl('mascot/flame-proud.png'),
  hanging: assetUrl('mascot/flame-hanging.png'),
  cheer: assetUrl('mascot/flame-cheer.png'),
  comfort: assetUrl('mascot/flame-comfort.png'),
  zen: assetUrl('mascot/flame-zen.png'),
  focused: assetUrl('mascot/flame-focused.png'),
  saiyan: assetUrl('mascot/flame-super-saiyan.png'),
  ssj2: assetUrl('mascot/flame-ssj-2.png'),
  ssj3: assetUrl('mascot/flame-ssj-3.png'),
  ssjBlue: assetUrl('mascot/flame-ssj-blue.png'),
  ssjRose: assetUrl('mascot/flame-ssj-rose.png'),
  empty: assetUrl('mascot/flame-detective.png'),
  archiveEmpty: assetUrl('mascot/flame-archive-empty.png'),
  delete: assetUrl('mascot/flame-delete.png'),
  allDone: assetUrl('mascot/flame-all-done.png'),
  reminder: assetUrl('mascot/flame-reminder.png'),
  rateUs: assetUrl('mascot/flame-rate-us.png'),
};

export const SAIYAN_FORM_META: Record<
  Exclude<SaiyanForm, 'none'>,
  {
    variant: MascotVariant;
    label: string;
    shortLabel: string;
    unlockDays: number;
    badgeBg: string;
    badgeText: string;
    barClass: string;
    auraInner: string;
    auraOuter: string;
    sparkColor: string;
    accentColor: string;
    borderClass: string;
    tagline: string;
  }
> = {
  ssj1: {
    variant: 'saiyan',
    label: 'Super Saiyan 1',
    shortLabel: 'SSJ 1',
    unlockDays: 50,
    badgeBg: '#78350F',
    badgeText: '#FEF08A',
    barClass: 'saiyan-bar-gradient',
    auraInner: 'rgba(254, 240, 138, 0.92)',
    auraOuter: 'rgba(251, 191, 36, 0.48)',
    sparkColor: '#FDE047',
    accentColor: '#F59E0B',
    borderClass: 'border-amber-400/90',
    tagline: 'Pure golden flame unlocked at Day 50.',
  },
  ssj2: {
    variant: 'ssj2',
    label: 'Super Saiyan 2',
    shortLabel: 'SSJ 2',
    unlockDays: 70,
    badgeBg: '#713F12',
    badgeText: '#FEF9C3',
    barClass: 'saiyan-bar-gradient',
    auraInner: 'rgba(254, 240, 138, 0.96)',
    auraOuter: 'rgba(245, 158, 11, 0.56)',
    sparkColor: '#38BDF8',
    accentColor: '#EAB308',
    borderClass: 'border-yellow-400/95',
    tagline: 'Sharper spikes + crackling lightning aura at Day 70.',
  },
  ssj3: {
    variant: 'ssj3',
    label: 'Super Saiyan 3',
    shortLabel: 'SSJ 3',
    unlockDays: 90,
    badgeBg: '#451A03',
    badgeText: '#FDE047',
    barClass: 'ssj3-bar-gradient',
    auraInner: 'rgba(253, 224, 71, 0.98)',
    auraOuter: 'rgba(234, 88, 12, 0.52)',
    sparkColor: '#FEF08A',
    accentColor: '#EA580C',
    borderClass: 'border-orange-400/90',
    tagline: 'Full golden mane & stoic focus unlocked at Day 90.',
  },
  blue: {
    variant: 'ssjBlue',
    label: 'Super Saiyan Blue',
    shortLabel: 'Blue',
    unlockDays: 120,
    badgeBg: '#0C4A6E',
    badgeText: '#BAE6FD',
    barClass: 'ssj-blue-bar-gradient',
    auraInner: 'rgba(186, 230, 253, 0.95)',
    auraOuter: 'rgba(6, 182, 212, 0.55)',
    sparkColor: '#67E8F9',
    accentColor: '#06B6D4',
    borderClass: 'border-cyan-400/90',
    tagline: 'Calm god-level cyan mastery unlocked at Day 120.',
  },
  rose: {
    variant: 'ssjRose',
    label: 'Super Saiyan Rosé',
    shortLabel: 'Rosé',
    unlockDays: 150,
    badgeBg: '#831843',
    badgeText: '#FBCFE8',
    barClass: 'ssj-rose-bar-gradient',
    auraInner: 'rgba(251, 207, 232, 0.95)',
    auraOuter: 'rgba(219, 39, 119, 0.50)',
    sparkColor: '#F472B6',
    accentColor: '#DB2777',
    borderClass: 'border-pink-400/90',
    tagline: 'Iconic rose-pink composure unlocked at Day 150.',
  },
};

export function saiyanFormToVariant(form: SaiyanForm, fallback: MascotVariant): MascotVariant {
  if (form === 'none') return fallback;
  return SAIYAN_FORM_META[form].variant;
}

export function variantToSaiyanForm(variant: MascotVariant): SaiyanForm {
  switch (variant) {
    case 'saiyan':
      return 'ssj1';
    case 'ssj2':
      return 'ssj2';
    case 'ssj3':
      return 'ssj3';
    case 'ssjBlue':
      return 'blue';
    case 'ssjRose':
      return 'rose';
    default:
      return 'none';
  }
}

export const MASCOT_LABELS: Record<MascotVariant, { title: string; usedIn: string }> = {
  happy: { title: 'Happy Flame', usedIn: 'Welcome, top bar & settings' },
  sleepy: { title: 'Sleepy Zzz', usedIn: 'Welcome calm center' },
  hanging: { title: 'Hanging Swing', usedIn: 'Top-left green string' },
  cheer: { title: 'Party Jump', usedIn: 'Level-up celebration' },
  proud: { title: 'Trophy Hero', usedIn: 'Overall bar & calendar' },
  comfort: { title: 'Heart Hug', usedIn: 'Slip / reset empathy' },
  zen: { title: 'Zen Lotus', usedIn: 'Onboarding calm curve' },
  focused: { title: 'Headband Ready', usedIn: 'Add habit & starter' },
  empty: { title: 'Detective', usedIn: 'Empty habit / filter' },
  archiveEmpty: { title: 'Empty Bucket', usedIn: 'Archived empty state' },
  delete: { title: 'Careful Bin', usedIn: 'Delete confirm modal' },
  allDone: { title: 'Chill 100%', usedIn: 'All habits done today' },
  reminder: { title: 'Ring Bell', usedIn: 'Daily reminder card' },
  rateUs: { title: 'Star Hug', usedIn: 'Support / Rate card' },
  saiyan: { title: 'Super Saiyan 1', usedIn: 'Day 50 • Golden Form' },
  ssj2: { title: 'Super Saiyan 2', usedIn: 'Day 70 • Lightning Form' },
  ssj3: { title: 'Super Saiyan 3', usedIn: 'Day 90 • Golden Mane' },
  ssjBlue: { title: 'SSJ Blue', usedIn: 'Day 120 • God Cyan' },
  ssjRose: { title: 'SSJ Rosé', usedIn: 'Day 150 • Legend Rosé' },
};
