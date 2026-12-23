import React from 'react';
import { getHabitIconOption } from '../config/icons';
import { HabitVectorIcon } from '../config/tablerIcons';
import { NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import type { HabitIconId } from '../types';

interface HabitIconGlyphProps {
  icon: HabitIconId;
  /** Completed streak days — upgrades `'flame'` to `/icons/flame.png` at Day 9+ */
  days?: number;
  /** Force red flame graphic even before Day 9 (e.g. celebrations) */
  forceRedFlame?: boolean;
  /** Legacy prop retained for callers; vectors automatically follow `currentColor` */
  invert?: boolean;
  strokeWidth?: number;
  className?: string;
}

/**
 * Unified habit icon renderer:
 * - Uniform MIT-licensed Tabler 24x24 vector icons (`currentColor`, zero external requests)
 * - Automatic Day 9+ flame upgrade (`flame` -> custom red `/icons/flame.png`)
 */
export const HabitIconGlyph: React.FC<HabitIconGlyphProps> = ({
  icon,
  days = 0,
  forceRedFlame = false,
  strokeWidth = 1.9,
  className = 'w-[20px] h-[20px]',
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

  return <HabitVectorIcon id={icon} className={className} strokeWidth={strokeWidth} />;
};
