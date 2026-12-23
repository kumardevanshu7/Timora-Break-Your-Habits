import React, { useEffect, useState } from 'react';
import { Award, Check, FastForward, RotateCcw, Share2, Sparkles, Star, Trophy, X, Zap } from 'lucide-react';
import type { AchievementStatus } from '../config/achievements';
import type { ShopTitleBadge } from '../config/xpShop';
import {
  EVOLUTION_STAGES,
  getEvolutionStageByNumber,
  hasEvolutionImage,
  type CharacterGender,
} from '../config/evolution';
import {
  XP_PER_BALANCED_FIFTH_DAY,
  XP_PER_CLEAN_DAY,
  type OverallLevelStatus,
} from '../config/overallLevels';
import { getPastelColor } from '../config/colors';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { useModalEffects } from '../hooks/useModalEffects';

interface OverallLevelSheetProps {
  open: boolean;
  status: OverallLevelStatus;
  gender: CharacterGender;
  demoMode: boolean;
  equippedTitle?: ShopTitleBadge;
  featuredBadge?: AchievementStatus | null;
  unlockedBadgesCount?: number;
  totalBadgesCount?: number;
  onShareJourney?: () => void;
  onClose: () => void;
  onBoostTop5: () => void;
}

export const OverallLevelSheet: React.FC<OverallLevelSheetProps> = ({
  open,
  status,
  gender,
  demoMode,
  equippedTitle,
  featuredBadge,
  unlockedBadgesCount = 0,
  totalBadgesCount = 40,
  onShareJourney,
  onClose,
  onBoostTop5,
}) => {
  const [previewStageNum, setPreviewStageNum] = useState<number | null>(null);
  const [previewGender, setPreviewGender] = useState<CharacterGender | null>(null);
  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  useEffect(() => {
    if (!open) {
      setPreviewStageNum(null);
      setPreviewGender(null);
    }
  }, [open]);

  if (!open) return null;

  const shownGender: CharacterGender = previewGender ?? gender;
  const isPreviewingOtherGender = shownGender !== gender;
  const isPreviewing =
    previewStageNum !== null && previewStageNum !== status.evolution.stage;
  const shownStage =
    previewStageNum !== null
      ? getEvolutionStageByNumber(previewStageNum)
      : status.evolution;
  const shownTitle = shownGender === 'girl' ? shownStage.girlTitle : shownStage.boyTitle;
  const shownHasArt = hasEvolutionImage(shownStage, shownGender);

  const pct = Math.round(status.progressRatio * 100);
  const xpRemainingForLevel = Math.max(0, status.xpForNext - status.xpIntoLevel);

  const heroBgClass =
    shownStage.aura === 'blue'
      ? 'bg-gradient-to-b from-[#061826] via-[#082B40] to-[#04121E] text-white border border-cyan-300/60'
      : shownStage.aura === 'rose'
        ? 'bg-gradient-to-b from-[#240717] via-[#3A0C26] to-[#1A0510] text-white border border-pink-300/60'
        : shownStage.aura === 'ssj1' || shownStage.aura === 'ssj2' || shownStage.aura === 'ssj3'
          ? 'bg-gradient-to-b from-[#1C1606] via-[#2A1F04] to-[#171203] text-white border border-amber-300/70'
          : 'bg-gradient-to-b from-[#EFF8FF] to-[#FFFFFF] border border-sky-200/70 shadow-card';

  const isDarkHero = shownStage.isDarkHero;

  return (
    <div
      className="fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-[2px] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Overall level and evolution path"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[92vh] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl bg-[#FAF9F6]"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed swipe-down header */}
        <div
          className="shrink-0 border-b border-neutral-200/60 bg-[#FAF9F6] touch-none cursor-grab active:cursor-grabbing"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>
          <div className="px-5 pt-1.5 pb-3.5 flex items-center justify-between gap-3">
            <div>
              <p
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: shownStage.accentColor }}
              >
                {isPreviewing
                  ? `Preview • Stage ${shownStage.stage} of ${EVOLUTION_STAGES.length}`
                  : `Stage ${status.evolution.stage} of ${EVOLUTION_STAGES.length} • ${status.evolution.label}`}
              </p>
              <h3 className="font-serif text-[26px] leading-tight text-[#171717]">
                {isPreviewing
                  ? `${shownStage.label} (Lv ${shownStage.minLevel}–${shownStage.maxLevel})`
                  : `Level ${status.level} of ${status.maxLevel}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close level details"
              className="-mr-1.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
            >
              <span className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        {/* Scroll body */}
        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-2 space-y-4 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >
          {/* Hero Character Evolution Card */}
          <div className={`rounded-3xl p-4 text-center relative overflow-hidden ${heroBgClass}`}>
            {/* Equipped Title Badge + Featured Achievement + Share Story */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2.5">
              {equippedTitle && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border"
                  style={{
                    backgroundColor: equippedTitle.badgeBg,
                    color: equippedTitle.badgeText,
                    borderColor: equippedTitle.borderColor,
                  }}
                >
                  <Award className="w-3 h-3" />
                  {equippedTitle.name}
                </span>
              )}
              {featuredBadge && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: featuredBadge.accent }}
                >
                  <Trophy className="w-3 h-3" />
                  {featuredBadge.title}
                </span>
              )}
              {onShareJourney && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onShareJourney();
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition active:scale-95 ${
                    isDarkHero
                      ? 'bg-white/20 text-white border border-white/25'
                      : 'bg-[#171717] text-white'
                  }`}
                >
                  <Share2 className="w-2.5 h-2.5" />
                  Share • {unlockedBadgesCount}/{totalBadgesCount}
                </button>
              )}
            </div>
            {/* Boy / Girl Toggle + Reset Preview Pill */}
            <div className="flex items-center justify-center gap-2 mb-1">
              <div
                className={`inline-flex rounded-full p-0.5 ${
                  isDarkHero
                    ? 'bg-white/15 border border-white/20'
                    : 'bg-white border border-sky-200/80 shadow-sm'
                }`}
              >
                {(['boy', 'girl'] as CharacterGender[]).map((g) => {
                  const active = shownGender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setPreviewGender(g === gender ? null : g);
                      }}
                      className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                        active
                          ? isDarkHero
                            ? 'bg-white text-[#171717]'
                            : 'bg-[#171717] text-white'
                          : isDarkHero
                            ? 'text-white/75'
                            : 'text-neutral-500'
                      }`}
                    >
                      {g === 'boy' ? 'Boy' : 'Girl'}
                    </button>
                  );
                })}
              </div>

              {isPreviewing && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setPreviewStageNum(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition ${
                    isDarkHero
                      ? 'bg-white/20 text-white border border-white/25'
                      : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" />
                  My Lv {status.level}
                </button>
              )}
            </div>

            <div className="flex justify-center py-2.5">
              <EvolutionCharacter
                stage={shownStage}
                gender={shownGender}
                size={162}
              />
            </div>

            {isPreviewingOtherGender && (
              <p
                className={`mb-1.5 text-[10.5px] font-bold ${
                  isDarkHero ? 'text-white/80' : 'text-sky-700'
                }`}
              >
                Previewing {shownGender === 'girl' ? 'Girl' : 'Boy'} • Your active avatar stays{' '}
                {gender === 'girl' ? 'Girl' : 'Boy'}
              </p>
            )}

            <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase bg-white/95 text-[#0F2540]">
              {isDarkHero ? (
                <Zap className="w-3.5 h-3.5 fill-current" style={{ color: shownStage.accentColor }} />
              ) : (
                <Sparkles className="w-3.5 h-3.5" style={{ color: shownStage.accentColor }} />
              )}
              {shownTitle} • Stage {shownStage.stage}
            </div>

            {!shownHasArt && (
              <p className="mt-1.5 text-[11px] font-semibold text-amber-200/90">
                Stage {shownStage.stage} character art waiting to be added.
              </p>
            )}

            {/* Clean Level XP Progress Bar */}
            <div className="mt-3 px-1">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className={isDarkHero ? 'text-white/85' : 'text-[#0F2540]'}>
                  Your Lv {status.level} • {status.totalXp.toLocaleString()} XP
                </span>
                <span className={isDarkHero ? 'text-white/75' : 'text-neutral-500'}>
                  {status.level >= status.maxLevel
                    ? 'Max Level Reached'
                    : `${xpRemainingForLevel.toLocaleString()} XP to Lv ${status.level + 1}`}
                </span>
              </div>
              <div
                className={`h-2.5 rounded-full overflow-hidden ${
                  isDarkHero ? 'bg-white/20' : 'bg-sky-100'
                }`}
              >
                <div
                  className="h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    width: `${status.level >= status.maxLevel ? 100 : Math.max(5, pct)}%`,
                    background: isDarkHero
                      ? 'linear-gradient(90deg, rgba(255,255,255,0.92), rgba(255,255,255,0.65))'
                      : `linear-gradient(90deg, ${status.evolution.accentColor}, #0EA5E9)`,
                  }}
                />
              </div>
            </div>

            <p
              className={`mt-2.5 text-[12px] leading-snug ${
                isDarkHero ? 'text-white/80' : 'text-neutral-600'
              }`}
            >
              {isPreviewing
                ? `Unlocks at Level ${shownStage.minLevel} — Reward: ${shownStage.reward}`
                : status.nextEvolution
                  ? `Next evolution at Level ${status.nextEvolution.minLevel} (${status.nextEvolution.label}) — ${status.levelsToNextEvolution} level${status.levelsToNextEvolution === 1 ? '' : 's'} away.`
                  : 'You conquered every evolution up to Level 100!'}
            </p>

            {/* Stage 1–10 Preview Selector (never alters real level!) */}
            <div className="mt-3">
              <p
                className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkHero ? 'text-white/60' : 'text-neutral-400'
                }`}
              >
                Preview Stages 1 → 10
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {EVOLUTION_STAGES.map((st) => {
                  const active = shownStage.stage === st.stage;
                  const unlocked = status.level >= st.minLevel;
                  return (
                    <button
                      key={st.stage}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setPreviewStageNum(
                          st.stage === status.evolution.stage ? null : st.stage
                        );
                      }}
                      className={`h-8 rounded-xl text-[11px] font-extrabold transition active:scale-95 border ${
                        active
                          ? isDarkHero
                            ? 'bg-white text-[#171717] border-white shadow-sm'
                            : 'bg-[#0F2540] text-white border-[#0F2540] shadow-sm'
                          : isDarkHero
                            ? unlocked
                              ? 'bg-white/20 text-white border-white/25'
                              : 'bg-white/5 text-white/65 border-white/15'
                            : unlocked
                              ? 'bg-white text-[#0F2540] border-sky-200'
                              : 'bg-neutral-100/90 text-neutral-500 border-neutral-200/80'
                      }`}
                    >
                      S{st.stage}
                    </button>
                  );
                })}
              </div>
            </div>

            {demoMode && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setPreviewStageNum(null);
                  onBoostTop5();
                }}
                className={`mt-3 w-full h-10 rounded-full text-[12px] font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
                  isDarkHero
                    ? 'bg-white/15 text-white border border-white/25'
                    : 'bg-[#0F2540] text-white'
                }`}
              >
                <FastForward className="w-3.5 h-3.5" />
                Demo: +1 Day to Top 5 Habits
              </button>
            )}
          </div>

          {/* Clean Consumer-Friendly "How Your Score Is Earned" Card */}
          <div className="rounded-3xl bg-white border border-neutral-200/75 p-4 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <h4 className="text-[13.5px] font-bold text-[#171717]">
                  How Your Score Is Earned
                </h4>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-extrabold tabular-nums">
                {status.totalXp.toLocaleString()} XP
              </span>
            </div>

            <div className="space-y-2">
              <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/60 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#171717]">Daily Clean Days</p>
                  <p className="text-[11px] text-neutral-500">
                    +{XP_PER_CLEAN_DAY} XP per clean day ({status.totalCleanDays} logged)
                  </p>
                </div>
                <span className="text-[13px] font-extrabold text-emerald-600 tabular-nums shrink-0">
                  +{status.dailyXp.toLocaleString()} XP
                </span>
              </div>

              <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/60 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#171717]">Milestone Bonuses</p>
                  <p className="text-[11px] text-neutral-500">
                    +30 to +1,200 XP per badge ({status.milestonesCleared} unlocked)
                  </p>
                </div>
                <span className="text-[13px] font-extrabold text-sky-600 tabular-nums shrink-0">
                  +{status.milestoneXp.toLocaleString()} XP
                </span>
              </div>

              {status.penaltyXp > 0 && (
                <div className="rounded-2xl bg-rose-50/90 border border-rose-200/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-rose-800">Fall Penalties</p>
                    <p className="text-[11px] text-rose-600">
                      Logged {status.totalFalls} fall{status.totalFalls === 1 ? '' : 's'} — stay strong!
                    </p>
                  </div>
                  <span className="text-[13px] font-extrabold text-rose-700 tabular-nums shrink-0">
                    −{status.penaltyXp.toLocaleString()} XP
                  </span>
                </div>
              )}

              <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/60 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#171717]">Top-5 Balance Bonus</p>
                  <p className="text-[11px] text-neutral-500">
                    +{XP_PER_BALANCED_FIFTH_DAY} XP × your 5th-best habit ({status.fifthHighestDays}d)
                  </p>
                </div>
                <span className="text-[13px] font-extrabold text-amber-600 tabular-nums shrink-0">
                  +{status.consistencyXp.toLocaleString()} XP
                </span>
              </div>
            </div>

            {/* Your Top 5 Habits snapshot */}
            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Your Top 5 Active Habits
              </p>
              {status.top5.map((row) => {
                const col = row.habit ? getPastelColor(row.habit.colorId) : null;
                const rowBarPct = Math.min(100, Math.round((row.days / 50) * 100));
                return (
                  <div
                    key={row.rank}
                    className="rounded-2xl px-3 py-2 bg-[#FAF9F6] border border-neutral-200/50 flex items-center gap-2.5"
                  >
                    <span className="w-6 h-6 rounded-full bg-white border border-neutral-200 flex items-center justify-center text-[11px] font-extrabold text-neutral-600 shrink-0">
                      {row.rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold truncate text-[#171717]">
                          {row.habit ? row.habit.title : 'Add a habit to boost balance XP'}
                        </p>
                        <span className="text-[11.5px] font-bold tabular-nums text-neutral-700 shrink-0">
                          {row.days}d
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-neutral-200/70 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${row.days > 0 ? Math.max(6, rowBarPct) : 0}%`,
                            backgroundColor: col ? col.accent : '#CBD5E1',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 10-Stage Evolution Rewards Roadmap with Real Artwork Thumbnails! */}
          <div className="space-y-2 pb-1">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <h4 className="text-[12px] font-extrabold uppercase tracking-wider text-neutral-500">
                  10 Evolution Rewards (Lv 1 → 100)
                </h4>
              </div>
              <span className="text-[10.5px] font-bold text-sky-600">
                Tap to preview
              </span>
            </div>

            {EVOLUTION_STAGES.map((stage) => {
              const unlocked = status.level >= stage.minLevel;
              const isCurrent = status.evolution.stage === stage.stage;
              const isSelected = shownStage.stage === stage.stage;
              const isFinal = stage.stage === EVOLUTION_STAGES.length;
              const stageTitle = shownGender === 'girl' ? stage.girlTitle : stage.boyTitle;
              const rangeText =
                stage.stage === 1 ? 'Lv 1–9' : `Lv ${stage.minLevel}–${stage.maxLevel}`;

              return (
                <button
                  key={stage.stage}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setPreviewStageNum(
                      stage.stage === status.evolution.stage ? null : stage.stage
                    );
                  }}
                  className={`w-full text-left rounded-2xl px-3 py-2.5 border flex items-center gap-3 transition active:scale-[0.99] ${
                    isFinal && unlocked
                      ? 'bg-gradient-to-r from-[#FCE7F3] via-[#FFF1F2] to-[#FEF3C7] border-pink-300 shadow-sm'
                      : isSelected
                        ? 'bg-white border-sky-400 shadow-sm'
                        : isCurrent
                          ? 'bg-white border-emerald-400 shadow-sm'
                          : unlocked
                            ? 'bg-emerald-50/55 border-emerald-200/70'
                            : 'bg-white/75 border-neutral-200/60'
                  }`}
                >
                  {/* Real character artwork thumbnail (silhouette if still locked!) */}
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-black/5 overflow-hidden"
                    style={{
                      backgroundColor: unlocked ? stage.badgeBg : '#F1F5F9',
                    }}
                  >
                    <EvolutionCharacter
                      stage={stage}
                      gender={shownGender}
                      size={44}
                      compact
                      lockedSilhouette={!unlocked && !isSelected}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-bold text-[#171717] leading-snug flex items-center gap-1">
                        {unlocked && (
                          <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0" />
                        )}
                        <span>
                          {stage.label} • {stageTitle}
                        </span>
                      </p>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0"
                        style={{
                          backgroundColor: unlocked ? stage.badgeBg : '#F1F5F9',
                          color: unlocked ? stage.badgeText : '#64748B',
                        }}
                      >
                        {rangeText}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5 leading-snug">
                      <Award className="w-3 h-3 shrink-0" style={{ color: stage.accentColor }} />
                      <span>{stage.reward}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
