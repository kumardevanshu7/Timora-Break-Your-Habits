import React from 'react';
import { ChevronRight, Trophy, Zap } from 'lucide-react';
import type { CharacterGender } from '../config/evolution';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { ShopTitleBadge } from '../config/xpShop';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';

interface OverallLevelBarProps {
  status: OverallLevelStatus;
  gender: CharacterGender;
  activeCount: number;
  closestDayProgressPct: number;
  bestStreakDays: number;
  equippedTitle?: ShopTitleBadge;
  unlockedBadgesCount?: number;
  onOpen: () => void;
}

export const OverallLevelBar: React.FC<OverallLevelBarProps> = ({
  status,
  gender,
  activeCount,
  closestDayProgressPct,
  bestStreakDays,
  equippedTitle,
  unlockedBadgesCount = 0,
  onOpen,
}) => {
  const pct = Math.round(status.progressRatio * 100);
  const evo = status.evolution;
  const evoTitle = gender === 'girl' ? evo.girlTitle : evo.boyTitle;
  const isAscended = evo.stage >= 6;
  const headingColor = isAscended
    ? evo.aura === 'blue'
      ? '#0C4A6E'
      : evo.aura === 'rose'
        ? '#831843'
        : '#451A03'
    : '#0F2540';
  const subColor = isAscended ? 'rgba(23,23,23,0.74)' : '#64748B';

  return (
    <div className="mt-2.5 space-y-2">
      {/* Slim live 24h cycle progress bar */}
      <div className="flex items-center gap-2.5">
        <div className="flex-1 h-[5px] rounded-full bg-neutral-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#7DF09F] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${activeCount === 0 ? 0 : Math.max(0, Math.min(100, closestDayProgressPct))}%`,
            }}
          />
        </div>
        <span className="text-[10.5px] font-bold text-neutral-500 tabular-nums shrink-0">
          {activeCount === 0
            ? 'No active timers'
            : `${activeCount} live • Best ${bestStreakDays}d`}
        </span>
      </div>

      {/* Overall Level 1 -> 100 Evolution Card */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpen();
        }}
        className={`w-full rounded-[20px] px-3 py-2 flex items-center gap-2.5 text-left transition active:scale-[0.985] border shadow-card ${evo.cardBgClass} ${evo.cardBorderClass}`}
      >
        <div className="shrink-0 -my-1">
          <EvolutionCharacter
            stage={evo}
            gender={gender}
            size={52}
            compact={!isAscended && evo.aura === 'none'}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-[12.5px] font-extrabold tracking-tight truncate"
                style={{ color: headingColor }}
              >
                Lv {status.level}/{status.maxLevel} • {evo.label}
              </span>
              {isAscended && (
                <Zap
                  className="w-3.5 h-3.5 shrink-0 fill-current"
                  style={{ color: headingColor }}
                />
              )}
            </div>
            <span
              className="text-[11px] font-extrabold tabular-nums shrink-0"
              style={{ color: isAscended ? headingColor : evo.badgeText }}
            >
              {status.level >= 100 ? 'MAX' : `${pct}%`}
            </span>
          </div>

          <div
            className={`mt-1.5 h-[7px] rounded-full overflow-hidden ${
              isAscended ? 'bg-black/15' : 'bg-white/90 border border-sky-200/60'
            }`}
          >
            <div
              className="h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${status.level >= 100 ? 100 : Math.max(4, pct)}%`,
                background: isAscended
                  ? 'rgba(255,255,255,0.78)'
                  : `linear-gradient(90deg, ${evo.accentColor}, #38BDF8)`,
              }}
            />
          </div>

          <div className="mt-1 flex items-center justify-between gap-1.5">
            <p
              className="text-[10.5px] font-semibold truncate"
              style={{ color: subColor }}
            >
              {status.nextEvolution
                ? `${evoTitle} • Next Lv ${status.nextEvolution.minLevel} (${status.totalXp.toLocaleString()} XP)`
                : `${evoTitle} • Legend Max (${status.totalXp.toLocaleString()} XP)`}
            </p>
            <div className="flex items-center gap-1 shrink-0">
              {equippedTitle && (
                <span
                  className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold border leading-none"
                  style={{
                    backgroundColor: equippedTitle.badgeBg,
                    color: equippedTitle.badgeText,
                    borderColor: equippedTitle.borderColor,
                  }}
                >
                  {equippedTitle.name}
                </span>
              )}
              {unlockedBadgesCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100/90 text-amber-800 text-[9px] font-extrabold tabular-nums leading-none">
                  <Trophy className="w-2.5 h-2.5" />
                  {unlockedBadgesCount}
                </span>
              )}
            </div>
          </div>
        </div>

        <ChevronRight
          className="w-4 h-4 shrink-0"
          style={{ color: isAscended ? headingColor : evo.accentColor }}
        />
      </button>
    </div>
  );
};
