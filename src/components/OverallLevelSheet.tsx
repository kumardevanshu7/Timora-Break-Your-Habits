import React from 'react';
import { Check, FastForward, Sparkles, X, Zap } from 'lucide-react';
import {
  OVERALL_LEVEL_STAGES,
  type OverallLevelStatus,
} from '../config/overallLevels';
import { getPastelColor } from '../config/colors';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { SaiyanForm } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface OverallLevelSheetProps {
  open: boolean;
  status: OverallLevelStatus;
  demoMode: boolean;
  activeForm: SaiyanForm;
  onClose: () => void;
  onSelectForm: (form: SaiyanForm, showPopup?: boolean) => void;
  onBoostTop5: () => void;
}

const FORM_CHIPS: Array<{ id: SaiyanForm; label: string }> = [
  { id: 'none', label: 'Base' },
  { id: 'ssj1', label: 'SSJ 1' },
  { id: 'ssj2', label: 'SSJ 2' },
  { id: 'ssj3', label: 'SSJ 3' },
  { id: 'blue', label: 'Blue' },
  { id: 'rose', label: 'Rosé' },
];

export const OverallLevelSheet: React.FC<OverallLevelSheetProps> = ({
  open,
  status,
  demoMode,
  activeForm,
  onClose,
  onSelectForm,
  onBoostTop5,
}) => {
  if (!open) return null;

  const effectiveForm: SaiyanForm =
    activeForm !== 'none'
      ? activeForm
      : status.isSuperSaiyanLogo
        ? 'ssj1'
        : 'none';
  const meta = effectiveForm !== 'none' ? SAIYAN_FORM_META[effectiveForm] : null;
  const pct = Math.round(status.progressRatio * 100);

  const heroBgClass =
    effectiveForm === 'blue'
      ? 'bg-gradient-to-b from-[#061826] via-[#082B40] to-[#04121E] text-white border border-cyan-300/60'
      : effectiveForm === 'rose'
        ? 'bg-gradient-to-b from-[#240717] via-[#3A0C26] to-[#1A0510] text-white border border-pink-300/60'
        : meta
          ? 'bg-gradient-to-b from-[#1C1606] via-[#2A1F04] to-[#171203] text-white border border-amber-300/70'
          : 'bg-gradient-to-b from-[#EFF8FF] to-[#FFFFFF] border border-sky-200/70 shadow-card';

  return (
    <div
      className="fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[92vh] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl bg-[#FAF9F6]"
        style={{ paddingBottom: 'calc(var(--sab) + 18px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed header */}
        <div className="shrink-0 border-b border-neutral-200/60 bg-[#FAF9F6]">
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-neutral-300/80" />
          </div>
          <div className="px-5 pt-1.5 pb-3.5 flex items-center justify-between gap-3">
            <div>
              <p
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: meta ? meta.accentColor : '#0284C7' }}
              >
                {meta ? `${meta.shortLabel} • Live Aura Active` : 'Overall Level System'}
              </p>
              <h3 className="font-serif text-[26px] leading-tight text-[#171717]">
                {meta ? meta.label : `Level ${status.displayLevel} of 10`}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close overall level details"
              className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center active:scale-95 transition"
            >
              <X className="w-4.5 h-4.5 text-neutral-600" />
            </button>
          </div>
        </div>

        {/* Scroll body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-2 space-y-4">
          {/* Hero Logo Evolution Card with Live 5-Form Switcher */}
          <div className={`rounded-3xl p-4 text-center relative overflow-hidden ${heroBgClass}`}>
            <div className="flex justify-center py-2">
              <CloudBallMascot
                variant={meta ? meta.variant : status.displayLevel >= 1 ? 'proud' : 'happy'}
                saiyanForm={effectiveForm}
                size={134}
                radiantBlue={status.isRadiantBlue && !meta}
              />
            </div>

            <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase bg-white/90 text-[#0F2540]">
              {meta ? (
                <>
                  <Zap className="w-3.5 h-3.5" style={{ color: meta.badgeBg, fill: meta.sparkColor }} />
                  {meta.label} • Day {meta.unlockDays}+ Form
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                  {status.currentTitle} • Bluish-White Form
                </>
              )}
            </div>

            <p
              className={`mt-2 text-[12px] leading-snug ${
                meta ? 'text-white/80' : 'text-neutral-600'
              }`}
            >
              {meta
                ? meta.tagline
                : status.nextStage
                  ? `Get any 5 habits to ${status.nextStage.targetDays} days to clear Level ${status.nextStage.level}. Level 10 (5×75d) unlocks the golden Super Saiyan logo!`
                  : 'All 10 levels conquered!'}
            </p>

            {/* Live Form Switcher Strip */}
            <div className="mt-3.5 flex gap-1.5 overflow-x-auto no-scrollbar justify-center flex-wrap">
              {FORM_CHIPS.map((chip) => {
                const selected = effectiveForm === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      onSelectForm(chip.id, chip.id !== 'none');
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition active:scale-95 ${
                      selected
                        ? 'bg-white text-[#171717] shadow-sm'
                        : meta
                          ? 'bg-white/15 text-white/90 border border-white/20'
                          : 'bg-white border border-sky-200 text-[#0F2540]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {demoMode && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onBoostTop5();
                }}
                className={`mt-3 w-full h-10 rounded-full text-[12px] font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
                  meta
                    ? 'bg-white/15 text-white border border-white/25'
                    : 'bg-[#0F2540] text-white'
                }`}
              >
                <FastForward className="w-3.5 h-3.5" />
                Demo: +1 Day to Top 5 Habits
              </button>
            )}
          </div>

          {/* Exact Algorithm Breakdown Card */}
          <div className="rounded-3xl bg-white border border-neutral-200/75 p-4 shadow-card">
            <h4 className="text-[12px] font-extrabold uppercase tracking-wider text-neutral-500">
              Algorithm Calculation (Order-Statistic Top-5)
            </h4>
            <div className="mt-2 rounded-2xl bg-[#F4F9FF] border border-sky-100 p-3 font-mono text-[11px] leading-relaxed text-[#0F2540]">
              <div>d(1) ≥ d(2) ≥ d(3) ≥ d(4) ≥ <strong>d(5) = {status.fifthHighestDays}d</strong></div>
              <div>Level = max&#123; L | d(5) ≥ T_L &#125; → <strong>Lv {status.clearedLevel}</strong></div>
              <div className="mt-1">{status.formulaLabel} = <strong>{pct}%</strong></div>
              <div>Remaining R = Σ max(0, T_next − dᵢ) = <strong>{status.remainingTaskDays} task-days</strong></div>
            </div>

            <div className="mt-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-neutral-400">
                <span>YOUR TOP 5 QUALIFYING HABITS</span>
                <span>Target: {status.nextStage ? `${status.nextStage.targetDays}d` : '75d MAX'}</span>
              </div>
              {status.top5.map((row) => {
                const col = row.habit ? getPastelColor(row.habit.colorId) : null;
                return (
                  <div
                    key={row.rank}
                    className={`rounded-2xl px-3 py-2 border flex items-center gap-2.5 ${
                      row.qualifiedForNext
                        ? 'bg-emerald-50/70 border-emerald-200/80'
                        : 'bg-[#FAF9F6] border-neutral-200/60'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                        row.qualifiedForNext
                          ? 'bg-emerald-500 text-white'
                          : 'bg-white border border-neutral-200 text-neutral-600'
                      }`}
                    >
                      {row.qualifiedForNext ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : row.rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold truncate text-[#171717]">
                          {row.habit ? row.habit.title : 'Empty slot (add a habit)'}
                        </p>
                        <span className="text-[11.5px] font-bold tabular-nums text-neutral-700 shrink-0">
                          {row.days}d
                          {row.daysNeeded > 0 && (
                            <span className="text-neutral-400 font-medium"> (−{row.daysNeeded})</span>
                          )}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-neutral-200/70 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(row.days > 0 ? 6 : 0, Math.round(row.absRatio * 100))}%`,
                            backgroundColor: row.qualifiedForNext
                              ? '#22C55E'
                              : col
                                ? col.accent
                                : '#CBD5E1',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete Overall Level 1 -> 10 Ladder */}
          <div className="space-y-2 pb-1">
            <h4 className="text-[12px] font-extrabold uppercase tracking-wider text-neutral-500 px-1">
              Level 1 → 10 Roadmap (Any 5 Habits)
            </h4>
            {OVERALL_LEVEL_STAGES.map((stage) => {
              const cleared = status.clearedLevel >= stage.level;
              const isNext = status.nextStage?.level === stage.level;
              const isFinal = stage.level === 10;

              return (
                <div
                  key={stage.level}
                  className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-2 transition ${
                    isFinal && cleared
                      ? 'saiyan-bar-gradient border-amber-400 shadow-sm'
                      : isNext
                        ? 'bg-white border-sky-400 shadow-sm'
                        : cleared
                          ? 'bg-sky-50/70 border-sky-200/80'
                          : 'bg-white/70 border-neutral-200/60 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                        isFinal && cleared
                          ? 'bg-amber-950 text-amber-200'
                          : cleared
                            ? 'bg-sky-500 text-white'
                            : isNext
                              ? 'bg-[#0F2540] text-white'
                              : 'bg-neutral-200/80 text-neutral-600'
                      }`}
                    >
                      {cleared ? (
                        isFinal ? (
                          <Zap className="w-3.5 h-3.5 fill-amber-300" />
                        ) : (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        )
                      ) : (
                        stage.level
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#171717] truncate">
                        Lv {stage.level} • {stage.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {stage.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="text-[12px] font-extrabold tabular-nums text-[#0F2540] shrink-0">
                    5×{stage.targetDays}d
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
