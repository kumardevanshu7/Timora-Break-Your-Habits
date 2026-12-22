import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Edit3,
  FastForward,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { getPastelColor } from '../config/colors';
import { getHabitIcon } from '../config/icons';
import { getHabitSaiyanForm, getLevelInfo, LEVEL_STAGES } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { Habit } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { useModalEffects } from '../hooks/useModalEffects';

interface HabitDetailSheetProps {
  habit: Habit | null;
  isCheckedToday: boolean;
  demoMode: boolean;
  onClose: () => void;
  onToggleToday: (habit: Habit) => void;
  onAdvanceDemoDay: (habit: Habit) => void;
  onSlipReset: (habit: Habit) => void;
  onToggleArchive: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

export const HabitDetailSheet: React.FC<HabitDetailSheetProps> = ({
  habit,
  isCheckedToday,
  demoMode,
  onClose,
  onToggleToday,
  onAdvanceDemoDay,
  onSlipReset,
  onToggleArchive,
  onEdit,
  onRequestDelete,
}) => {
  const [confirmSlip, setConfirmSlip] = useState(false);

  const handleClose = () => {
    setConfirmSlip(false);
    onClose();
  };

  useEffect(() => {
    setConfirmSlip(false);
  }, [habit?.id]);

  useModalEffects(Boolean(habit), handleClose);
  const drag = useSheetDragClose({ onClose: handleClose });

  if (!habit) return null;

  const color = getPastelColor(habit.colorId);
  const Icon = getHabitIcon(habit.icon);
  const level = getLevelInfo(habit.days);
  const saiyanForm = getHabitSaiyanForm(habit.days);
  const formMeta = saiyanForm !== 'none' ? SAIYAN_FORM_META[saiyanForm] : null;
  const isSaiyan = level.isSuperSaiyan;

  return (
    <div
      className="fixed inset-0 z-40 bg-neutral-950/35 backdrop-blur-[2px] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={habit.title}
      style={drag.backdropStyle}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[90vh] bg-[#FAF9F6] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swipe-down Drag handle & Header */}
        <div
          className="shrink-0 border-b border-neutral-200/50 touch-none cursor-grab active:cursor-grabbing"
          {...drag.handleTouchProps}
        >
        <div className="pt-3 pb-1 flex justify-center">
          <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                formMeta ? `${formMeta.barClass} shadow-saiyan` : ''
              }`}
              style={
                formMeta
                  ? undefined
                  : { backgroundColor: color.fill, color: color.iconTint }
              }
            >
              {isSaiyan ? (
                <Zap
                  className="w-6 h-6 fill-current"
                  style={{ color: formMeta ? formMeta.badgeBg : '#92400E' }}
                />
              ) : (
                <Icon className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-[25px] leading-tight text-[#171717] truncate">
                {habit.title}
              </h3>
              <p className="text-[12.5px] font-medium text-neutral-500 mt-0.5">
                {habit.note || 'Stay gentle, stay steady — one clean day at a time.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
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
          className="flex-1 overflow-y-auto no-scrollbar pt-3.5 pb-2 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >

        {/* Current cumulative bar card */}
        <div className="px-5">
          <div
            className={`rounded-3xl p-4 ${
              isSaiyan
                ? 'bg-gradient-to-br from-amber-50 to-yellow-100 border border-amber-300 shadow-saiyan'
                : 'bg-white border border-neutral-200/75 shadow-card'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  {habit.days >= 150
                    ? 'Maximum Form Achieved'
                    : formMeta
                      ? formMeta.label
                      : level.label}
                </p>
                <p className="text-[28px] font-extrabold leading-tight text-[#171717] tabular-nums mt-0.5">
                  Day {habit.days}
                  <span className="text-[15px] font-semibold text-neutral-400">
                    {' '}
                    / {habit.days >= 150 ? '150+' : `${level.targetDays} days`}
                  </span>
                </p>
                <p className="text-[12.5px] font-medium text-neutral-600 mt-1">
                  {habit.days >= 150
                    ? 'Maximum Rosé Legend form reached ⚡ Keep going!'
                    : level.index === 0
                      ? `${level.daysLeft} day(s) until Level 1 (9 days total)`
                      : formMeta
                        ? `${formMeta.label} active • ${level.daysLeft}d to ${level.targetDays}d`
                        : `Same bar extended! ${level.daysLeft}d until ${level.targetDays} days`}
                </p>
              </div>
              <CloudBallMascot
                variant={formMeta ? formMeta.variant : habit.days > 0 ? 'proud' : 'focused'}
                saiyanForm={saiyanForm}
                size={84}
                showMotionLines={false}
              />
            </div>

            {/* Wide pastel bar inside detail */}
            <div className="mt-4 h-4 rounded-full bg-neutral-100 overflow-hidden relative">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  formMeta ? formMeta.barClass : ''
                }`}
                style={{
                  width: `${habit.days >= 150 ? 100 : habit.days === 0 ? 0 : Math.max(8, Math.round(level.barRatio * 100))}%`,
                  backgroundColor: formMeta ? undefined : color.fill,
                }}
              />
            </div>

            {/* Action buttons */}
            <div className="mt-4 grid grid-cols-1 gap-2.5">
              {habit.archived ? (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onToggleArchive(habit);
                    handleClose();
                  }}
                  className="h-12 rounded-2xl bg-sky-600 text-white font-bold text-[14.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                >
                  <ArchiveRestore className="w-[18px] h-[18px]" />
                  Restore habit to check in
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      onToggleToday(habit);
                    }}
                    className={`h-12 rounded-2xl font-bold text-[14.5px] flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                      isCheckedToday
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#171717] text-white'
                    }`}
                  >
                    <Check className="w-[18px] h-[18px]" />
                    {isCheckedToday
                      ? 'Logged clean today (tap to undo)'
                      : 'Log clean day today (+1)'}
                  </button>

                  {demoMode && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        onAdvanceDemoDay(habit);
                      }}
                      className="h-11 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[13.5px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                    >
                      <FastForward className="w-4 h-4" />
                      Demo: +1 Day (Test Level Up / SSJ ⚡)
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Cumulative Milestone Ladder: 7 -> 9 -> 11 -> 17 -> 21 -> 37 -> 43 -> 50 */}
        <div className="px-5 mt-5">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-[12.5px] font-extrabold uppercase tracking-wider text-neutral-500">
              Cumulative Level Ladder
            </h4>
            <span className="text-[11px] font-semibold text-neutral-400">
              Never resets on level-up
            </span>
          </div>

          <div className="space-y-2">
            {LEVEL_STAGES.map((stage) => {
              const completed = habit.days >= stage.targetDays;
              const isCurrent =
                !completed &&
                habit.days >= stage.prevTargetDays &&
                habit.days < stage.targetDays;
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
                              : 'bg-neutral-200/70 text-neutral-500'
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
                      ) : (
                        stage.index === 0 ? 'S' : stage.index
                      )}
                    </span>
                    <div>
                      <p className="text-[13.5px] font-bold leading-tight text-[#171717]">
                        {stage.label}
                        {stage.index > 0 && (
                          <span className="ml-1.5 text-[11px] font-semibold text-neutral-500">
                            (+{stage.addedDays}d)
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-neutral-500 leading-tight mt-0.5">
                        {stage.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="text-[13px] font-extrabold tabular-nums text-[#171717]">
                    {stage.targetDays}d
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Best stats */}
        <div className="px-5 mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white border border-neutral-200/70 px-4 py-3">
            <p className="text-[11px] font-semibold text-neutral-400">Best Streak</p>
            <p className="text-[20px] font-extrabold text-[#171717] tabular-nums">
              {habit.bestDays} days
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-neutral-200/70 px-4 py-3">
            <p className="text-[11px] font-semibold text-neutral-400">Slips / Resets</p>
            <p className="text-[20px] font-extrabold text-[#171717] tabular-nums">
              {habit.slips}
            </p>
          </div>
        </div>

        {/* Edit / Archive / Slip / Delete controls */}
        <div className="px-5 mt-4 flex items-center gap-2">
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
              handleClose();
            }}
            className="flex-1 h-11 rounded-2xl bg-white border border-sky-200 text-[13px] font-semibold text-sky-700 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            {habit.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
            {habit.archived ? 'Restore' : 'Archive'}
          </button>

          {!confirmSlip ? (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setConfirmSlip(true);
              }}
              className="px-3 h-11 rounded-2xl bg-white border border-amber-200 text-[12.5px] font-semibold text-amber-800 flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Slip
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onSlipReset(habit);
                setConfirmSlip(false);
                onClose();
              }}
              className="px-3 h-11 rounded-2xl bg-amber-500 text-white text-[12.5px] font-bold flex items-center justify-center active:scale-95 transition"
            >
              Reset 0
            </button>
          )}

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
