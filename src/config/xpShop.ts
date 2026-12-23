export type ShopItemKind = 'card' | 'title';

export interface ShopCardTheme {
  id: string;
  kind: 'card';
  name: string;
  wordmark: string;
  subtitle: string;
  costXp: number;
  /** Warm paper plate background (top section of Pic-1 greeting ticket card) */
  plateBg: string;
  /** Bold gradient applied to the stylized wordmark text */
  wordmarkGradient: string;
  /** Full outer translucent frame gradient fading into rich color */
  shellGradient: string;
  /** Solid accent color of the notched ticket stub peeking out below */
  stubBg: string;
  /** Subtle border glow around the frosted outer shell */
  borderColor: string;
  /** Color of icon/text inside the stub */
  stubInk: string;
}

export interface ShopTitleBadge {
  id: string;
  kind: 'title';
  name: string;
  subtitle: string;
  costXp: number;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
}

export const DEFAULT_CARD_ID = 'sunset-flame';
export const DEFAULT_TITLE_ID = 'fresh-spark';

export const SHOP_CARD_THEMES: ShopCardTheme[] = [
  {
    id: 'sunset-flame',
    kind: 'card',
    name: 'Sunset Flame',
    wordmark: 'moments',
    subtitle: 'the story of your streak',
    costXp: 0,
    plateBg: '#F2EFE6',
    wordmarkGradient: 'linear-gradient(135deg, #EF4444 0%, #F97316 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(44,44,46,0.92) 0%, rgba(164,62,38,0.88) 62%, #EA580C 100%)',
    stubBg: '#F97316',
    borderColor: 'rgba(255,255,255,0.22)',
    stubInk: '#FFF7ED',
  },
  {
    id: 'aurora-mint',
    kind: 'card',
    name: 'Aurora Mint',
    wordmark: 'clarity',
    subtitle: 'calm mind, steady days',
    costXp: 120,
    plateBg: '#EEF5F1',
    wordmarkGradient: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(28,36,34,0.94) 0%, rgba(16,118,92,0.88) 62%, #10B981 100%)',
    stubBg: '#10B981',
    borderColor: 'rgba(167,243,208,0.32)',
    stubInk: '#ECFDF5',
  },
  {
    id: 'cloud-drift',
    kind: 'card',
    name: 'Cloud Drift',
    wordmark: 'breeze',
    subtitle: 'light habits, clear skies',
    costXp: 180,
    plateBg: '#EFF4FA',
    wordmarkGradient: 'linear-gradient(135deg, #0284C7 0%, #3B82F6 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(26,34,48,0.94) 0%, rgba(14,116,184,0.88) 62%, #0EA5E9 100%)',
    stubBg: '#0EA5E9',
    borderColor: 'rgba(186,230,253,0.32)',
    stubInk: '#F0F9FF',
  },
  {
    id: 'cyber-violet',
    kind: 'card',
    name: 'Cyber Violet',
    wordmark: 'focus',
    subtitle: 'deep discipline mode',
    costXp: 280,
    plateBg: '#F4F1FA',
    wordmarkGradient: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(31,26,46,0.94) 0%, rgba(91,33,182,0.88) 62%, #7C3AED 100%)',
    stubBg: '#8B5CF6',
    borderColor: 'rgba(221,214,254,0.3)',
    stubInk: '#F5F3FF',
  },
  {
    id: 'sakura-rose',
    kind: 'card',
    name: 'Sakura Rosé',
    wordmark: 'bloom',
    subtitle: 'soft power, unshaken grace',
    costXp: 360,
    plateBg: '#FAF0F4',
    wordmarkGradient: 'linear-gradient(135deg, #E11D48 0%, #EC4899 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(46,24,35,0.94) 0%, rgba(190,24,93,0.88) 62%, #EC4899 100%)',
    stubBg: '#F43F5E',
    borderColor: 'rgba(253,164,175,0.34)',
    stubInk: '#FFF1F2',
  },
  {
    id: 'solar-gold',
    kind: 'card',
    name: 'Solar Gold',
    wordmark: 'ascend',
    subtitle: 'forged in daily consistency',
    costXp: 500,
    plateBg: '#FAF6EB',
    wordmarkGradient: 'linear-gradient(135deg, #D97706 0%, #EAB308 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(42,35,20,0.94) 0%, rgba(180,104,12,0.9) 62%, #EAB308 100%)',
    stubBg: '#F59E0B',
    borderColor: 'rgba(253,224,71,0.35)',
    stubInk: '#FFFBEB',
  },
  {
    id: 'midnight-ink',
    kind: 'card',
    name: 'Midnight Ink',
    wordmark: 'silent',
    subtitle: 'quiet wins speak loudest',
    costXp: 680,
    plateBg: '#EDEDED',
    wordmarkGradient: 'linear-gradient(135deg, #171717 0%, #525252 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(24,24,27,0.96) 0%, rgba(39,39,42,0.95) 62%, #52525B 100%)',
    stubBg: '#3F3F46',
    borderColor: 'rgba(255,255,255,0.2)',
    stubInk: '#F4F4F5',
  },
  {
    id: 'crimson-legend',
    kind: 'card',
    name: 'Crimson Legend',
    wordmark: 'ignite',
    subtitle: 'unstoppable red flame tier',
    costXp: 950,
    plateBg: '#FAF0EF',
    wordmarkGradient: 'linear-gradient(135deg, #991B1B 0%, #EF4444 100%)',
    shellGradient: 'linear-gradient(180deg, rgba(42,18,18,0.95) 0%, rgba(153,27,27,0.92) 62%, #DC2626 100%)',
    stubBg: '#EF4444',
    borderColor: 'rgba(254,202,202,0.35)',
    stubInk: '#FEF2F2',
  },
];

export const SHOP_TITLE_BADGES: ShopTitleBadge[] = [
  {
    id: 'fresh-spark',
    kind: 'title',
    name: 'Fresh Spark',
    subtitle: 'Starter badge for Day 0 climbers',
    costXp: 0,
    badgeBg: '#EFF6FF',
    badgeText: '#1D4ED8',
    borderColor: '#BFDBFE',
  },
  {
    id: 'quiet-builder',
    kind: 'title',
    name: 'Quiet Builder',
    subtitle: 'Showing up when nobody watches',
    costXp: 90,
    badgeBg: '#ECFDF5',
    badgeText: '#047857',
    borderColor: '#A7F3D0',
  },
  {
    id: 'flame-keeper',
    kind: 'title',
    name: 'Flame Keeper',
    subtitle: 'Guarding the fire day after day',
    costXp: 200,
    badgeBg: '#FEF2F2',
    badgeText: '#B91C1C',
    borderColor: '#FECACA',
  },
  {
    id: 'night-watcher',
    kind: 'title',
    name: 'Night Watcher',
    subtitle: 'Won the late-night battle',
    costXp: 320,
    badgeBg: '#F5F3FF',
    badgeText: '#6D28D9',
    borderColor: '#DDD6FE',
  },
  {
    id: 'unbreakable',
    kind: 'title',
    name: 'Unbreakable',
    subtitle: 'Reset never broke your resolve',
    costXp: 520,
    badgeBg: '#FFFBEB',
    badgeText: '#B45309',
    borderColor: '#FDE68A',
  },
  {
    id: 'timeless-legend',
    kind: 'title',
    name: 'Timeless Legend',
    subtitle: 'Master of your own attention',
    costXp: 850,
    badgeBg: '#171717',
    badgeText: '#FDE047',
    borderColor: '#404040',
  },
];

export function getShopCardById(id: string | undefined): ShopCardTheme {
  return SHOP_CARD_THEMES.find((c) => c.id === id) ?? SHOP_CARD_THEMES[0];
}

export function getShopTitleById(id: string | undefined): ShopTitleBadge {
  return SHOP_TITLE_BADGES.find((t) => t.id === id) ?? SHOP_TITLE_BADGES[0];
}

export function getShopItemCost(id: string): number {
  const c = SHOP_CARD_THEMES.find((x) => x.id === id);
  if (c) return c.costXp;
  const t = SHOP_TITLE_BADGES.find((x) => x.id === id);
  return t ? t.costXp : 0;
}

export function getDefaultUnlockedShopIds(): string[] {
  return [DEFAULT_CARD_ID, DEFAULT_TITLE_ID];
}
