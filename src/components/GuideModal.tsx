import React from 'react';
import { BookOpen, Clock, Flame, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { EVOLUTION_STAGES } from '../config/evolution';
import { LEVEL_STAGES } from '../config/levels';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { hapticTap } from '../utils/haptics';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-neutral-950/40 backdrop-blur-sm flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Timora Guide"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[86vh] rounded-t-[32px] bg-[#FAF9F6] border-t border-neutral-200/80 shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 touch-none cursor-grab active:cursor-grabbing"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>

          <div className="px-5 pt-2 pb-3 flex items-center justify-between border-b border-neutral-200/60">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <BookOpen className="w-[18px] h-[18px]" />
              </span>
              <div>
                <h3 className="font-serif text-[23px] leading-tight text-[#171717]">Guide</h3>
                <p className="text-[11.5px] font-medium text-neutral-500">
                  How streaks, milestones & evolution work
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="w-11 h-11 -mr-1.5 rounded-full flex items-center justify-center active:scale-95 transition"
            >
              <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-4 h-4 text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4 overscroll-contain"
          data-lenis-prevent
          {...drag.bodyScrollTouchHandlers}
        >
          {/* Quick basics */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Clock, title: 'Live 24h', desc: 'Timer ticks every second', bg: 'bg-emerald-50 text-emerald-700' },
              { icon: Flame, title: 'Swipe Left', desc: 'Fall log or delete habit', bg: 'bg-orange-50 text-orange-700' },
              { icon: ShieldCheck, title: 'Hold Card', desc: 'See total days + badge', bg: 'bg-sky-50 text-sky-700' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white border border-neutral-200/75 p-3 text-center space-y-1.5"
              >
                <span className={`w-8 h-8 rounded-xl mx-auto flex items-center justify-center ${item.bg}`}>
                  <item.icon className="w-4 h-4" />
                </span>
                <p className="text-[11.5px] font-bold text-[#171717]">{item.title}</p>
                <p className="text-[10px] text-neutral-500 leading-tight">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Habit Bar Milestones */}
          <div className="rounded-[22px] bg-white border border-neutral-200/75 p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h4 className="text-[13.5px] font-bold text-[#171717]">
                Habit Bar Milestones (Same Bar Grows)
              </h4>
            </div>
            <p className="text-[11.5px] text-neutral-600 leading-relaxed">
              Your streak never resets to Day 1 when a level completes — the same bar simply stretches toward the next goal all the way to Day 365.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {LEVEL_STAGES.map((s) => {
                const formMeta = s.saiyanForm ? SAIYAN_FORM_META[s.saiyanForm] : null;
                const label =
                  s.shortLabel === `${s.targetDays}d`
                    ? s.shortLabel
                    : `${s.shortLabel}: ${s.targetDays}d`;
                return (
                  <span
                    key={s.index}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      formMeta
                        ? `${formMeta.barClass} ${formMeta.borderClass} text-[#171717]`
                        : 'bg-[#F7F6F2] border-neutral-200 text-neutral-700'
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Character Evolution */}
          <div className="rounded-[22px] bg-white border border-neutral-200/75 p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-500" />
              <h4 className="text-[13.5px] font-bold text-[#171717]">
                Character Evolution (Lv 1 → 100)
              </h4>
            </div>
            <p className="text-[11.5px] text-neutral-600 leading-relaxed">
              Every clean day across your active habits earns XP toward Overall Level 100. Your companion evolves every 10 levels through 10 unique stages.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {EVOLUTION_STAGES.map((s) => (
                <span
                  key={s.stage}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: s.badgeBg,
                    color: s.badgeText,
                  }}
                >
                  Lv {s.minLevel}: {s.label}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              onClose();
            }}
            className="w-full h-11 rounded-full bg-[#171717] text-white text-[13.5px] font-bold active:scale-[0.98] transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
