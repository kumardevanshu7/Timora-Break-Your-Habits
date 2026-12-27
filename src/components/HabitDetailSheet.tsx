import React from 'react';
import { format } from 'date-fns';
import {
  Archive,
  ArchiveRestore,
  Check,
  Clock,
  Edit3,
  FastForward,
  History,
  RotateCcw,
  Share2,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { getPastelColor } from '../config/colors';
import { getHabitSaiyanForm, getLevelInfo, LEVEL_STAGES } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { Habit } from '../types';
import { isNoFapHabit, NOFAP_STREAK_UNLOCK_DAYS } from '../utils/nofapDetector';
import { CloudBallMascot } from './CloudBallMascot';
import { HabitIconGlyph } from './HabitIconGlyph';
import { hapticTap } from '../utils/haptics';
import {
  formatLiveTimer,
  formatShortDuration,
  getCompletedDaysFromElapsed,
  getCurrentDayProgress,
  getFractionalDaysFromElapsed,
  getHabitElapsedMs,
  getRemainingToNextDayMs,
} from '../utils/timer';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { useModalEffects } from '../hooks/useModalEffects';

interface HabitDetailSheetProps {
  habit: Habit | null;
  nowMs: number;
  demoMode: boolean;
  onClose: () => void;
  onPressFall: (habit: Habit) => void;
  onAdvanceDemoDay: (habit: Habit) => void;
  onToggleArchive: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onShareStory?: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

function safeFormatTimestamp(ms: number | undefined, fallback: string): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return fallback;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return fallback;
  return format(d, 'MMM d, h:mm a');
}

export const HabitDetailSheet: React.FC<HabitDetailSheetProps> = ({
  habit,
  nowMs,
  demoMode,
  onClose,
  onPressFall,
  onAdvanceDemoDay,
  onToggleArchive,
  onEdit,
  onShareStory,
  onRequestDelete,
}) => {
  useModalEffects(Boolean(habit), onClose);
  const drag = useSheetDragClose({ onClose });

  if (!habit) return null;

  const color = getPastelColor(habit.colorId);

  const elapsedMs = getHabitElapsedMs(habit, nowMs);
  const liveDays = habit.archived ? habit.days : getCompletedDaysFromElapsed(elapsedMs);
  const hasRedFlame =
    liveDays >= NOFAP_STREAK_UNLOCK_DAYS && (habit.icon === 'flame' || isNoFapHabit(habit));
  const fracDays = getFractionalDaysFromElapsed(elapsedMs);
  const dayPct = Math.round(getCurrentDayProgress(elapsedMs) * 100);
  const remainingMs = getRemainingToNextDayMs(elapsedMs);

  const level = getLevelInfo(liveDays);
  const saiyanForm = getHabitSaiyanForm(liveDays);
  const formMeta = saiyanForm !== 'none' ? SAIYAN_FORM_META[saiyanForm] : null;
  const isSaiyan = level.isSuperSaiyan;
  const fallLogs = Array.isArray(habit.fallLogs) ? habit.fallLogs : [];

  const barPct =
    liveDays >= 365
      ? 100
      : elapsedMs <= 0
        ? 0
        : Math.max(4, Math.min(100, Math.round((fracDays / level.targetDays) * 100)));

  const startedLabel = safeFormatTimestamp(habit.startedAtMs, habit.createdAt || 'Recently');

  return (
    <div
      className="fixed inset-0 z-40 bg-neutral-950/35 backdrop-blur-[2px] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={habit.title}
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[90vh] bg-[#FAF9F6] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        {/* Drag handle & Header */}
        <div
          className="shrink-0 border-b border-neutral-200/50 touch-none cursor-grab active:cursor-grabbing"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>

          <div className="px-5 pt-2 pb-3.5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                  formMeta && !hasRedFlame ? `${formMeta.barClass} shadow-saiyan` : ''
                }`}
                style={
                  hasRedFlame
                    ? {
                        backgroundColor: '#FEE2E2',
                        color: '#DC2626',
                        boxShadow: isSaiyan
                          ? '0 0 0 2px rgba(251, 191, 36, 0.7), 0 6px 14px rgba(239, 68, 68, 0.25)'
                          : undefined,
                      }
                    : formMeta
                      ? undefined
                      : { backgroundColor: color.fill, color: color.iconTint }
                }
              >
                {hasRedFlame ? (
                  <HabitIconGlyph
                    icon="flame"
                    forceRedFlame
                    days={liveDays}
                    className="w-7 h-7"
                  />
                ) : isSaiyan ? (
                  <Zap
                    className="w-6 h-6 fill-current"
                    style={{ color: formMeta ? formMeta.badgeBg : '#92400E' }}
                  />
                ) : (
                  <HabitIconGlyph icon={habit.icon} days={liveDays} className="w-6 h-6" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  className={`font-serif ${
                    habit.title.length > 22 ? 'text-[20px]' : 'text-[23px]'
                  } leading-[1.2] text-[#171717] break-words`}
                >
                  {habit.title}
                </h3>
                <p className="text-[12px] font-medium text-neutral-500 mt-1 leading-snug break-words">
                  {habit.note || `Timer started ${startedLabel}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close habit details"
              className="-mr-1.5 -mt-1.5 w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <span className="w-9 h-9 rounded-full bg-white border border-neutral-200/80 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto no-scrollbar pt-3.5 pb-2 overscroll-contain space-y-4"
          {...drag.bodyScrollTouchHandlers}
        >
          {/* Live Quit Timer Hero Card */}
          <div className="px-5">
            <div
              className={`rounded-3xl p-4 ${
                isSaiyan
                  ? 'bg-gradient-to-br from-amber-50 to-yellow-100 border border-amber-300 shadow-saiyan'
                  : 'bg-white border border-neutral-200/75 shadow-card'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-500 inline-flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5" />
                    {habit.archived
                      ? 'Timer Paused'
                      : liveDays >= 365
                        ? 'Year Legend Running'
                        : `${formMeta ? formMeta.label : level.label} • Live`}
                  </p>
                  <p className="font-sans font-bold text-[30px] leading-tight text-[#171717] tabular-nums mt-0.5 tracking-[-0.015em]">
                    {formatLiveTimer(elapsedMs)}
                  </p>
                  <p className="text-[12px] font-semibold text-neutral-600 mt-1">
                    Day {liveDays} / {liveDays >= 365 ? '365+' : `${level.targetDays}d`} •{' '}
                    <span className="text-neutral-500 font-medium">
                      {habit.archived
                        ? 'Restore to resume timer'
                        : `${formatShortDuration(remainingMs)} to Day ${liveDays + 1}`}
                    </span>
                  </p>
                </div>
                <CloudBallMascot
                  variant={formMeta ? formMeta.variant : liveDays > 0 ? 'proud' : 'focused'}
                  saiyanForm={saiyanForm}
                  size={78}
                  showMotionLines={false}
                />
              </div>

              {/* Overall Milestone Bar */}
              <div className="mt-3.5 h-3.5 rounded-full bg-neutral-100 overflow-hidden relative">
                <div
                  className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                    formMeta ? formMeta.barClass : ''
                  }`}
                  style={{
                    width: `${barPct}%`,
                    backgroundColor: formMeta ? undefined : color.fill,
                  }}
                />
              </div>

              {/* Subtle 24-hour cycle bar */}
              {!habit.archived && (
                <div className="mt-2.5 flex items-center gap-2 text-[10.5px] font-bold text-neutral-500">
                  <Clock className="w-3 h-3 shrink-0" />
                  <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-[width] duration-700"
                      style={{ width: `${Math.max(2, dayPct)}%` }}
                    />
                  </div>
                  <span className="tabular-nums">{dayPct}% of 24h</span>
                </div>
              )}

              {/* Primary Action: Fall / Relapse OR Restore */}
              <div className="mt-4 grid grid-cols-1 gap-2">
                {habit.archived ? (
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      onToggleArchive(habit);
                      onClose();
                    }}
                    className="h-12 rounded-2xl bg-sky-600 text-white font-bold text-[14.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <ArchiveRestore className="w-[18px] h-[18px]" />
                    Restore & Resume Timer
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        onPressFall(habit);
                      }}
                      className="h-11 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold text-[13.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Fall — Log Reason & Restart Timer
                    </button>

                    {onShareStory && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          onShareStory(habit);
                        }}
                        className="h-10 rounded-2xl bg-[#171717] text-white font-bold text-[12.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                      >
                        <Share2 className="w-4 h-4" />
                        Share Milestone Story Card
                      </button>
                    )}

                    {demoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          onAdvanceDemoDay(habit);
                        }}
                        className="h-10 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[12.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                      >
                        <FastForward className="w-4 h-4" />
                        Demo: +24h (+1 Day / Test Level Up ⚡)
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Fall & Restart Log History inside the Habit! */}
          <div className="px-5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 mb-3">
              <h4 className="text-[12px] font-extrabold uppercase tracking-wider text-neutral-600 inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-neutral-500" />
                Fall & Restart Log ({fallLogs.length})
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-neutral-200/80 text-[10.5px] font-semibold text-neutral-500 whitespace-nowrap">
                Started {startedLabel}
              </span>
            </div>

            {fallLogs.length === 0 ? (
              <div className="rounded-[22px] bg-white border border-neutral-200/70 px-4 py-4 text-center">
                <p className="text-[12.5px] font-semibold text-neutral-600">
                  Zero falls logged yet. Keep that timer climbing!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {fallLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[22px] bg-white border border-rose-200/75 p-4 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11.5px] font-bold text-neutral-600">
                        {safeFormatTimestamp(log.atMs, 'Unknown date')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-[11px] font-extrabold tabular-nums shrink-0">
                        −{log.xpPenalty} XP
                      </span>
                    </div>

                    <p className="rounded-xl bg-[#FAF9F6] border border-neutral-200/60 px-3 py-2 text-[13px] font-medium text-[#171717] leading-relaxed break-words">
                      “{log.reason}”
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        Streak lasted{' '}
                        <span className="text-[#171717] font-bold">
                          {formatShortDuration(log.streakDurationMs)}
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Best Stats */}
          <div className="px-5 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white border border-neutral-200/70 px-4 py-3">
              <p className="text-[11px] font-semibold text-neutral-500">Best Streak</p>
              <p className="text-[20px] font-extrabold text-[#171717] tabular-nums">
                {Math.max(habit.bestDays, liveDays)}{' '}
                {Math.max(habit.bestDays, liveDays) === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-neutral-200/70 px-4 py-3">
              <p className="text-[11px] font-semibold text-neutral-500">Total Falls</p>
              <p className="text-[20px] font-extrabold text-[#171717] tabular-nums">
                {habit.slips}
              </p>
            </div>
          </div>

          {/* Cumulative Milestone Ladder: 7d -> 365d */}
          <div className="px-5">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-[12px] font-extrabold uppercase tracking-wider text-neutral-500">
                Cumulative Level Ladder
              </h4>
              <span className="text-[11px] font-semibold text-neutral-500">
                Every 24h = 1 Day
              </span>
            </div>

            <div className="space-y-2">
              {LEVEL_STAGES.map((stage) => {
                const completed = liveDays >= stage.targetDays;
                const isCurrent =
                  !completed &&
                  liveDays >= stage.prevTargetDays &&
                  liveDays < stage.targetDays;
                const isSSJStage = Boolean(stage.saiyanForm);
                const stageMeta = stage.saiyanForm ? SAIYAN_FORM_META[stage.saiyanForm] : null;

                return (
                  <div
                    key={stage.index}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 border transition ${
                      stageMeta && completed
                        ? `${stageMeta.barClass} ${stageMeta.borderClass} text-[#171717] shadow-sm`
                        : isCurrent
                          ? 'bg-white border-[#171717] shadow-sm'
                          : completed
                            ? 'bg-emerald-50/60 border-emerald-200/70'
                            : 'bg-white/60 border-neutral-200/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-extrabold ${
                          stageMeta && completed
                            ? ''
                            : completed
                              ? 'bg-emerald-500 text-white'
                              : isCurrent
                                ? 'bg-[#171717] text-white'
                                : 'bg-neutral-200/70 text-neutral-600'
                        }`}
                        style={
                          stageMeta && completed
                            ? { backgroundColor: stageMeta.badgeBg, color: stageMeta.badgeText }
                            : undefined
                        }
                      >
                        {completed ? (
                          isSSJStage ? (
                            <Zap className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          )
                        ) : stage.index === 0 ? (
                          'S'
                        ) : (
                          stage.index
                        )}
                      </span>
                      <div>
                        <p className="text-[13px] font-bold leading-tight text-[#171717]">
                          {stage.label}
                          {stage.index > 0 && (
                            <span className="ml-1.5 text-[11px] font-semibold text-neutral-500">
                              (+{stage.addedDays}d)
                            </span>
                          )}
                        </p>
                        <p className="text-[10.5px] text-neutral-500 leading-tight mt-0.5">
                          {stage.tagline}
                        </p>
                      </div>
                    </div>
                    <span className="text-[12.5px] font-extrabold tabular-nums text-[#171717]">
                      {stage.targetDays}d
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Edit / Archive / Delete */}
          <div className="px-5 flex items-center gap-2 pb-1">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onEdit(habit);
              }}
              className="flex-1 h-11 rounded-2xl bg-white border border-neutral-200/80 text-[13px] font-semibold text-neutral-700 flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Edit3 className="w-4 h-4" />
              Edit
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onToggleArchive(habit);
                onClose();
              }}
              className="flex-1 h-11 rounded-2xl bg-white border border-sky-200 text-[13px] font-semibold text-sky-700 flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              {habit.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
              {habit.archived ? 'Restore' : 'Archive'}
            </button>

            <button
              type="button"
              aria-label="Delete habit"
              onClick={() => {
                hapticTap();
                onRequestDelete(habit);
              }}
              className="w-11 h-11 rounded-2xl bg-white border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
