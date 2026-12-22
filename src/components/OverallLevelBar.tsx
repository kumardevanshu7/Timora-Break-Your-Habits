import React from 'react';
import { ChevronRight, Zap } from 'lucide-react';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { SaiyanForm } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface OverallLevelBarProps {
  status: OverallLevelStatus;
  activeForm: SaiyanForm;
  completedToday: number;
  totalHabits: number;
  onOpen: () => void;
}

export const OverallLevelBar: React.FC<OverallLevelBarProps> = ({
  status,
  activeForm,
  completedToday,
  totalHabits,
  onOpen,
}) => {
  const effectiveForm: SaiyanForm =
    activeForm !== 'none'
      ? activeForm
      : status.isSuperSaiyanLogo
        ? 'ssj1'
        : 'none';
  const meta = effectiveForm !== 'none' ? SAIYAN_FORM_META[effectiveForm] : null;
  const pct = Math.round(status.progressRatio * 100);
  const dailyPct = totalHabits === 0 ? 0 : Math.round((completedToday / totalHabits) * 100);

  return (
    <div className="mt-2.5 space-y-2">
      {/* Slim pic-1 daily check-in bar */}
      <div className="flex items-center gap-2.5">
        <div className="flex-1 h-[5px] rounded-full bg-neutral-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#7DF09F] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${dailyPct}%` }}
          />
        </div>
        <span className="text-[10.5px] font-bold text-neutral-400 tabular-nums shrink-0">
          Today {completedToday}/{totalHabits}
        </span>
      </div>

      {/* Overall Level Card */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpen();
        }}
        className={`w-full rounded-[20px] px-3 py-2 flex items-center gap-2.5 text-left transition active:scale-[0.985] ${
          meta
            ? `${meta.barClass} border ${meta.borderClass} shadow-card`
            : status.isRadiantBlue
              ? 'bg-gradient-to-r from-[#EFF8FF] via-[#F5FAFF] to-[#E6F4FF] border border-sky-200/90 shadow-card'
              : 'bg-[#F4F9FF] border border-sky-100/90 shadow-card'
        }`}
      >
        {/* Live Logo Character */}
        <div className="shrink-0 -my-1">
          <CloudBallMascot
            variant={meta ? meta.variant : status.displayLevel >= 1 ? 'proud' : 'happy'}
            saiyanForm={effectiveForm}
            size={48}
            radiantBlue={status.isRadiantBlue && !meta}
          />
        </div>

        {/* Level text + Top-5 progress bar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-[12.5px] font-extrabold tracking-tight truncate"
                style={{ color: meta ? meta.badgeBg : '#0F2540' }}
              >
                {meta
                  ? `${meta.label.toUpperCase()}`
                  : `Overall Lv ${status.displayLevel}/10`}
              </span>
              {meta && (
                <Zap
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: meta.badgeBg, fill: meta.sparkColor }}
                />
              )}
            </div>
            <span
              className="text-[11px] font-extrabold tabular-nums shrink-0"
              style={{ color: meta ? meta.badgeBg : '#0369A1' }}
            >
              {meta ? meta.shortLabel : `${pct}%`}
            </span>
          </div>

          <div
            className={`mt-1.5 h-[7px] rounded-full overflow-hidden ${
              meta ? 'bg-black/15' : 'bg-white/90 border border-sky-200/60'
            }`}
          >
            <div
              className="h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${meta ? 100 : Math.max(4, pct)}%`,
                background: meta
                  ? 'rgba(255,255,255,0.72)'
                  : 'linear-gradient(90deg, #5EB5FF, #38BDF8)',
              }}
            />
          </div>

          <p
            className="mt-1 text-[10.5px] font-semibold truncate"
            style={{ color: meta ? 'rgba(23,23,23,0.78)' : '#64748B' }}
          >
            {status.nextStage
              ? meta
                ? `Form preview • Real: ${status.qualifiedForNextCount}/5 ≥ ${status.nextStage.targetDays}d`
                : `${status.qualifiedForNextCount}/5 tasks ≥ ${status.nextStage.targetDays}d • ${status.remainingTaskDays}d left to Lv ${status.nextStage.level}`
              : 'Golden Super Saiyan logo unlocked across Timora ⚡'}
          </p>
        </div>

        <ChevronRight
          className="w-4 h-4 shrink-0"
          style={{ color: meta ? meta.badgeBg : '#38BDF8' }}
        />
      </button>
    </div>
  );
};
