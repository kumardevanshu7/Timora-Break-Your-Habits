import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Lock, Pin, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENT_CATEGORIES,
  evaluateAchievements,
  type AchievementCategory,
  type AchievementContext,
} from '../config/achievements';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { hapticTap } from '../utils/haptics';

interface AchievementsModalProps {
  open: boolean;
  context: AchievementContext;
  pinnedAchievementId?: string | null;
  onPinAchievement?: (id: string | null) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  context,
  pinnedAchievementId = null,
  onPinAchievement,
  onClose,
}) => {
  const [category, setCategory] = useState<AchievementCategory>('all');
  const [pinToast, setPinToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const evaluated = useMemo(
    () => (open ? evaluateAchievements(context) : { items: [], unlockedCount: 0, totalCount: 1 }),
    [open, context]
  );
  const visibleItems = useMemo(
    () =>
      category === 'all'
        ? evaluated.items
        : evaluated.items.filter((item) => item.category === category),
    [evaluated.items, category]
  );

  if (!open) return null;

  const overallPct = Math.round(
    (evaluated.unlockedCount / Math.max(1, evaluated.totalCount)) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/40 backdrop-blur-[2px] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="40 Achievements"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[90vh] bg-[#FAF9F6] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 16px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        {/* Drag handle & Header */}
        <div
          className="shrink-0 touch-none cursor-grab active:cursor-grabbing border-b border-neutral-200/60"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>
          <div className="px-5 pt-1.5 pb-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                <Trophy className="w-3.5 h-3.5" />
                Achievements Wall
              </div>
              <h2 className="font-serif text-[25px] leading-tight text-[#171717]">
                {evaluated.unlockedCount} / {evaluated.totalCount} Unlocked
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close achievements"
              className="-mr-1.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition shrink-0"
            >
              <span className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        {/* Summary progress bar + Category filter tabs */}
        <div className="px-5 pt-3 pb-2.5 shrink-0 space-y-3 bg-[#FAF9F6]">
          <div className="rounded-2xl bg-gradient-to-r from-[#FFFBEB] via-white to-[#EFF6FF] border border-amber-200/70 px-3.5 py-2.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[11.5px] font-bold text-neutral-700 mb-1">
                <span>Collection progress</span>
                <span className="tabular-nums text-amber-800">{overallPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-neutral-200/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                  style={{ width: `${Math.max(evaluated.unlockedCount > 0 ? 4 : 0, overallPct)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ACHIEVEMENT_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setCategory(cat.id);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition active:scale-95 ${
                    active
                      ? 'bg-[#171717] text-white'
                      : 'bg-white border border-neutral-200/80 text-neutral-600'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {(pinToast || onPinAchievement) && (
            <p className="text-[11px] font-medium text-neutral-500 flex items-center gap-1">
              <Pin className="w-3 h-3" />
              {pinToast || 'Tap any unlocked badge to pin it on your Profile.'}
            </p>
          )}
        </div>

        {/* Scrollable 40 Badges Grid */}
        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 pb-4 pt-1 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {visibleItems.map((item) => {
              const isPinned = item.unlocked && pinnedAchievementId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.unlocked || !onPinAchievement}
                  onClick={() => {
                    if (!item.unlocked || !onPinAchievement) return;
                    hapticTap();
                    const next = isPinned ? null : item.id;
                    onPinAchievement(next);
                    setPinToast(
                      next
                        ? `Pinned "${item.title}" to your Profile!`
                        : 'Unpinned — showing your latest badge'
                    );
                    if (toastTimerRef.current !== null) {
                      window.clearTimeout(toastTimerRef.current);
                    }
                    toastTimerRef.current = window.setTimeout(() => {
                      setPinToast(null);
                      toastTimerRef.current = null;
                    }, 2200);
                  }}
                  className={`text-left rounded-2xl p-3 border transition-all flex flex-col justify-between gap-2 ${
                    isPinned
                      ? 'bg-white border-amber-400 ring-2 ring-amber-300/70 shadow-card'
                      : item.unlocked
                        ? 'bg-white border-neutral-200/90 shadow-card active:scale-[0.97]'
                        : 'bg-neutral-100/75 border-neutral-200/60 opacity-85 cursor-default'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: item.unlocked ? `${item.accent}1A` : '#E5E7EB',
                        color: item.unlocked ? item.accent : '#6B7280',
                      }}
                    >
                      {item.unlocked ? (
                        <Trophy className="w-[18px] h-[18px]" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </span>
                    {isPinned ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400 text-amber-950">
                        <Pin className="w-2.5 h-2.5" />
                        Profile
                      </span>
                    ) : item.unlocked ? (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold text-white"
                        style={{ backgroundColor: item.accent }}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                        Done
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-neutral-500 tabular-nums">
                        {item.current}/{item.target}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-[12.5px] font-extrabold text-[#171717] leading-tight">
                      {item.title}
                    </p>
                    <p className="text-[10.5px] text-neutral-600 leading-snug mt-0.5">
                      {item.description}
                    </p>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-neutral-200/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.progressPct}%`,
                        backgroundColor: item.unlocked ? item.accent : '#9CA3AF',
                      }}
                    />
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
