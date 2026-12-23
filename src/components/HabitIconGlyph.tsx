import React from 'react';
import { getHabitIconOption } from '../config/icons';
import { NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import type { HabitIconId } from '../types';

interface HabitIconGlyphProps {
  icon: HabitIconId;
  /** Completed streak days — upgrades `'flame'` to `/icons/flame.png` at Day 9+ */
  days?: number;
  /** Force red flame graphic even before Day 9 (e.g. celebrations) */
  forceRedFlame?: boolean;
  /** Invert black outline PNGs to white (used inside dark `#171717` selected pills) */
  invert?: boolean;
  className?: string;
}

/**
 * Unified habit icon renderer supporting:
 * - User's custom transparent PNG icons (`snapchat`, `insta`, `fb`, `junk-food`)
 * - Automatic Day 9+ flame upgrade (`flame` -> custom red `/icons/flame.png`)
 * - Crisp Lucide vector fallback for all other icons
 */
export const HabitIconGlyph: React.FC<HabitIconGlyphProps> = ({
  icon,
  days = 0,
  forceRedFlame = false,
  invert = false,
  className = 'w-[19px] h-[19px]',
}) => {
  const opt = getHabitIconOption(icon);
  const showRedFlame =
    Boolean(opt.redFlameSrc) && (forceRedFlame || days >= NOFAP_STREAK_UNLOCK_DAYS);

  if (showRedFlame && opt.redFlameSrc) {
    return (
      <img
        src={opt.redFlameSrc}
        alt="Red Flame"
        draggable={false}
        className={`${className} object-contain select-none animate-fire-flicker drop-shadow-[0_2px_6px_rgba(239,68,68,0.45)]`}
      />
    );
  }

  if (opt.imageSrc) {
    return (
      <img
        src={opt.imageSrc}
        alt={opt.label}
        draggable={false}
        className={`${className} object-contain select-none ${
          invert ? 'brightness-0 invert' : 'opacity-90'
        }`}
      />
    );
  }

  const Icon = opt.Icon;
  return <Icon className={className} />;
};
