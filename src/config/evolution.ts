import type { MascotVariant } from '../types';
import { assetUrl } from '../utils/assetUrl';

export type CharacterGender = 'boy' | 'girl';
export type EvolutionAura = 'none' | 'sky' | 'ssj1' | 'ssj2' | 'ssj3' | 'blue' | 'rose';

export interface EvolutionStage {
  stage: number;
  minLevel: number;
  maxLevel: number;
  label: string;
  boyTitle: string;
  girlTitle: string;
  reward: string;
  boyFile: string;
  girlFile: string;
  hasBoyImage: boolean;
  hasGirlImage: boolean;
  aura: EvolutionAura;
  /** Fallback mascot if an artwork slot hasn't been added yet */
  fallbackVariant: MascotVariant;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  cardBgClass: string;
  cardBorderClass: string;
  isDarkHero: boolean;
}

/**
 * Live Boy & Girl Evolution PNGs enabled!
 * Optimized 640px true-alpha transparent artwork lives in:
 *   public/evolution/boy/boy-01.png ... boy-10.png   (10/10 ready)
 *   public/evolution/girl/girl-01.png ... girl-10.png (10/10 ready)
 */
export const USE_EVOLUTION_IMAGES = true;

export const EVOLUTION_STAGES: EvolutionStage[] = [
  {
    stage: 1,
    minLevel: 1,
    maxLevel: 9,
    label: 'Infant',
    boyTitle: 'Little Spark Boy',
    girlTitle: 'Little Spark Girl',
    reward: 'Starter Journey Crest',
    boyFile: './evolution/boy/boy-01.png',
    girlFile: './evolution/girl/girl-01.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'none',
    fallbackVariant: 'happy',
    accentColor: '#38BDF8',
    badgeBg: '#E0F2FE',
    badgeText: '#0369A1',
    cardBgClass: 'bg-[#F4F9FF]',
    cardBorderClass: 'border-sky-100/90',
    isDarkHero: false,
  },
  {
    stage: 2,
    minLevel: 10,
    maxLevel: 19,
    label: 'Toddler',
    boyTitle: 'First Step Boy',
    girlTitle: 'First Step Girl',
    reward: 'Evolution Badge I + Streak Glow',
    boyFile: './evolution/boy/boy-02.png',
    girlFile: './evolution/girl/girl-02.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'none',
    fallbackVariant: 'sleepy',
    accentColor: '#60A5FA',
    badgeBg: '#DBEAFE',
    badgeText: '#1D4ED8',
    cardBgClass: 'bg-[#F4F9FF]',
    cardBorderClass: 'border-blue-100/90',
    isDarkHero: false,
  },
  {
    stage: 3,
    minLevel: 20,
    maxLevel: 29,
    label: 'Child',
    boyTitle: 'Rising Kid',
    girlTitle: 'Rising Girl',
    reward: 'Evolution Badge II + Consistency Shield',
    boyFile: './evolution/boy/boy-03.png',
    girlFile: './evolution/girl/girl-03.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'none',
    fallbackVariant: 'cheer',
    accentColor: '#34D399',
    badgeBg: '#D1FAE5',
    badgeText: '#047857',
    cardBgClass: 'bg-gradient-to-r from-[#EFF8FF] to-[#ECFDF5]',
    cardBorderClass: 'border-emerald-200/80',
    isDarkHero: false,
  },
  {
    stage: 4,
    minLevel: 30,
    maxLevel: 39,
    label: 'Pre-Teen',
    boyTitle: 'Swift Challenger',
    girlTitle: 'Swift Challenger',
    reward: 'Evolution Badge III + Sky Aura',
    boyFile: './evolution/boy/boy-04.png',
    girlFile: './evolution/girl/girl-04.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'sky',
    fallbackVariant: 'focused',
    accentColor: '#22D3EE',
    badgeBg: '#CFFAFE',
    badgeText: '#0E7490',
    cardBgClass: 'bg-gradient-to-r from-[#EFF8FF] via-[#F0FDFA] to-[#E6F4FF]',
    cardBorderClass: 'border-cyan-200/85',
    isDarkHero: false,
  },
  {
    stage: 5,
    minLevel: 40,
    maxLevel: 49,
    label: 'Teen',
    boyTitle: 'Iron Will Teen',
    girlTitle: 'Iron Will Teen',
    reward: 'Evolution Badge IV + Focus Emblem',
    boyFile: './evolution/boy/boy-05.png',
    girlFile: './evolution/girl/girl-05.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'sky',
    fallbackVariant: 'proud',
    accentColor: '#6366F1',
    badgeBg: '#E0E7FF',
    badgeText: '#4338CA',
    cardBgClass: 'bg-gradient-to-r from-[#EEF2FF] via-[#F5F8FF] to-[#E0F2FE]',
    cardBorderClass: 'border-indigo-200/90',
    isDarkHero: false,
  },
  {
    stage: 6,
    minLevel: 50,
    maxLevel: 59,
    label: 'Young Adult',
    boyTitle: 'Awakened Fighter',
    girlTitle: 'Golden Striker',
    reward: 'Golden SSJ 1 Aura Unlocked',
    boyFile: './evolution/boy/boy-06.png',
    girlFile: './evolution/girl/girl-06.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'ssj1',
    fallbackVariant: 'saiyan',
    accentColor: '#F59E0B',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    cardBgClass: 'saiyan-bar-gradient',
    cardBorderClass: 'border-amber-400/90',
    isDarkHero: true,
  },
  {
    stage: 7,
    minLevel: 60,
    maxLevel: 69,
    label: 'Prime Adult',
    boyTitle: 'Golden Striker',
    girlTitle: 'Golden Knight',
    reward: 'SSJ 2 Lightning Aura Unlocked',
    boyFile: './evolution/boy/boy-07.png',
    girlFile: './evolution/girl/girl-07.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'ssj2',
    fallbackVariant: 'ssj2',
    accentColor: '#EAB308',
    badgeBg: '#FEF9C3',
    badgeText: '#854D0E',
    cardBgClass: 'saiyan-bar-gradient',
    cardBorderClass: 'border-yellow-400/95',
    isDarkHero: true,
  },
  {
    stage: 8,
    minLevel: 70,
    maxLevel: 79,
    label: 'Elite Warrior',
    boyTitle: 'Thunder Ascendant',
    girlTitle: 'Radiant Valkyrie',
    reward: 'SSJ 3 Golden Mane Unlocked',
    boyFile: './evolution/boy/boy-08.png',
    girlFile: './evolution/girl/girl-08.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'ssj3',
    fallbackVariant: 'ssj3',
    accentColor: '#EA580C',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    cardBgClass: 'ssj3-bar-gradient',
    cardBorderClass: 'border-orange-400/90',
    isDarkHero: true,
  },
  {
    stage: 9,
    minLevel: 80,
    maxLevel: 89,
    label: 'Grandmaster',
    boyTitle: 'Azure Sovereign',
    girlTitle: 'Azure Sovereign',
    reward: 'God Cyan Aura Unlocked',
    boyFile: './evolution/boy/boy-09.png',
    girlFile: './evolution/girl/girl-09.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'blue',
    fallbackVariant: 'ssjBlue',
    accentColor: '#06B6D4',
    badgeBg: '#CFFAFE',
    badgeText: '#155E75',
    cardBgClass: 'ssj-blue-bar-gradient',
    cardBorderClass: 'border-cyan-400/90',
    isDarkHero: true,
  },
  {
    stage: 10,
    minLevel: 90,
    maxLevel: 100,
    label: 'Legend',
    boyTitle: 'Rosé Champion',
    girlTitle: 'Rosé Queen',
    reward: 'Final Rosé Legend Crown',
    boyFile: './evolution/boy/boy-10.png',
    girlFile: './evolution/girl/girl-10.png',
    hasBoyImage: true,
    hasGirlImage: true,
    aura: 'rose',
    fallbackVariant: 'ssjRose',
    accentColor: '#DB2777',
    badgeBg: '#FCE7F3',
    badgeText: '#9D174D',
    cardBgClass: 'ssj-rose-bar-gradient',
    cardBorderClass: 'border-pink-400/90',
    isDarkHero: true,
  },
];

export function getEvolutionStageForLevel(level: number): EvolutionStage {
  const safe = Number.isFinite(level) ? level : 1;
  const clamped = Math.max(1, Math.min(100, Math.floor(safe)));
  return (
    EVOLUTION_STAGES.find((s) => clamped >= s.minLevel && clamped <= s.maxLevel) ??
    EVOLUTION_STAGES[0]
  );
}

export function getEvolutionStageByNumber(stageNumber: number): EvolutionStage {
  const safe = Number.isFinite(stageNumber) ? stageNumber : 1;
  const clamped = Math.max(1, Math.min(EVOLUTION_STAGES.length, Math.floor(safe)));
  return EVOLUTION_STAGES[clamped - 1];
}

export function hasEvolutionImage(stage: EvolutionStage, gender: CharacterGender): boolean {
  if (!USE_EVOLUTION_IMAGES) return false;
  return gender === 'girl' ? stage.hasGirlImage : stage.hasBoyImage;
}

export function getEvolutionImageSrc(stage: EvolutionStage, gender: CharacterGender): string {
  return assetUrl(gender === 'girl' ? stage.girlFile : stage.boyFile);
}
