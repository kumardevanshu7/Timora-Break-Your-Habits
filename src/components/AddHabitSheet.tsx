import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { PASTEL_COLORS, getPastelColor } from '../config/colors';
import { getLevelInfo } from '../config/levels';
import {
  HABIT_ICON_CATEGORIES,
  HABIT_ICONS,
  HABIT_PRESETS,
  getHabitIconOption,
  type HabitIconCategory,
} from '../config/icons';
import type { Habit, HabitIconId } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { HabitIconGlyph } from './HabitIconGlyph';
import { ModernTimePicker } from './ModernTimePicker';
import { hapticTap } from '../utils/haptics';
import { formatTotalHoursTimer, getCompletedDaysFromElapsed } from '../utils/timer';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { useModalEffects } from '../hooks/useModalEffects';

interface AddHabitSheetProps {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    note: string;
    icon: HabitIconId;
    colorId: string;
    startedAtMs: number;
  }) => void;
}

export const AddHabitSheet: React.FC<AddHabitSheetProps> = ({
  open,
  editingHabit,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [icon, setIcon] = useState<HabitIconId>('smartphone-off');
  const [iconCategory, setIconCategory] = useState<HabitIconCategory>('all');
  const [colorId, setColorId] = useState<string>(PASTEL_COLORS[16].id);
  const [startedAtMs, setStartedAtMs] = useState<number>(() => Date.now());
  const [titleError, setTitleError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setIconCategory('all');
    setTitleError(null);
    if (editingHabit) {
      setTitle(editingHabit.title);
      setNote(editingHabit.note);
      setIcon(editingHabit.icon);
      setColorId(editingHabit.colorId);
      setStartedAtMs(editingHabit.startedAtMs || Date.now());
    } else {
      setTitle('');
      setNote('');
      setIcon('smartphone-off');
      setStartedAtMs(Date.now());
      // Rotate starter pastel gently
      const idx = Math.floor(Math.random() * PASTEL_COLORS.length);
      setColorId(PASTEL_COLORS[idx].id);
    }
  }, [open, editingHabit]);

  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  if (!open) return null;

  const selectedColor = getPastelColor(colorId);
  const nowMs = Date.now();
  const MAX_BACKDATE_MS = 10 * 365 * 86_400_000;
  const safePreviewStartMs = Number.isFinite(startedAtMs)
    ? Math.max(nowMs - MAX_BACKDATE_MS, Math.min(nowMs, startedAtMs))
    : nowMs;
  const previewElapsedMs = Math.max(0, nowMs - safePreviewStartMs);
  const previewDays = getCompletedDaysFromElapsed(previewElapsedMs);
  const previewLevel = getLevelInfo(previewDays);
  const previewTargetMs = Math.max(1, previewLevel.targetDays) * 86_400_000;
  const previewPct = Math.max(
    12,
    Math.min(100, Math.round((previewElapsedMs / previewTargetMs) * 100))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setTitleError('Please enter a habit name.');
      return;
    }
    const submitNow = Date.now();
    const safeStartMs = Number.isFinite(startedAtMs)
      ? Math.max(submitNow - MAX_BACKDATE_MS, Math.min(submitNow, startedAtMs))
      : submitNow;
    setTitleError(null);
    hapticTap();
    onSave({
      id: editingHabit?.id,
      title: cleanTitle,
      note: note.trim(),
      icon,
      colorId,
      startedAtMs: safeStartMs,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/35 backdrop-blur-[2px] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={editingHabit ? 'Edit habit' : 'Add new habit'}
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[460px] max-h-[92vh] bg-[#FAF9F6] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl"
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

          {/* Header */}
          <div className="px-5 pt-2 pb-3 flex items-center justify-between border-b border-neutral-200/50">
            <div>
              <h3 className="font-serif text-[26px] leading-tight text-[#171717]">
                {editingHabit ? 'Edit habit' : 'Break a habit'}
              </h3>
              <p className="text-[12.5px] font-medium text-neutral-500">
                7d → 9 → 11 → 21 → 50 → 150 → 217 → 365d ⚡
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
            >
              <span className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto no-scrollbar pt-3.5 pb-2 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >

        {/* Live pastel horizontal bar preview (matches v2.0.8 right-side serif timer!) */}
        <div className="px-5 mb-4">
          <div className="relative rounded-[22px] border border-neutral-200/75 bg-white overflow-hidden h-[72px] flex items-center px-3.5 shadow-card">
            <div
              className="absolute inset-y-0 left-0 transition-all duration-300 rounded-[21px]"
              style={{
                width: `${previewPct}%`,
                backgroundColor: selectedColor.fill,
              }}
            />
            <div className="relative z-10 flex items-center justify-between w-full gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor:
                      icon === 'flame' && previewDays >= 9
                        ? 'rgba(254,226,226,0.9)'
                        : 'rgba(255,255,255,0.68)',
                    color: selectedColor.iconTint,
                  }}
                >
                  <HabitIconGlyph icon={icon} days={previewDays} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold truncate text-[#171717]">
                    {title.trim() || 'No Doomscrolling'}
                  </p>
                  <p className="text-[11px] font-medium text-neutral-600">
                    {selectedColor.name} • Live 24h bar
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-sans font-semibold text-[18px] leading-none tracking-[0.01em] text-[#171717] tabular-nums">
                  {formatTotalHoursTimer(previewElapsedMs)}
                </p>
                <p className="text-[11px] font-semibold text-neutral-600 tabular-nums mt-1 leading-none">
                  {previewDays}/{previewDays >= 365 ? '365+' : previewLevel.targetDays}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick presets (new habit only) */}
        {!editingHabit && (
          <div className="px-5 mb-4">
            <p className="text-[11.5px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
              Quick ideas
            </p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {HABIT_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setTitle(preset.title);
                    setIcon(preset.icon);
                    setColorId(preset.colorId);
                    setNote(preset.note);
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-neutral-200/80 text-[12.5px] font-semibold text-neutral-700 active:scale-95 transition"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Title & note inputs */}
        <div className="px-5 space-y-3">
          <div>
            <label htmlFor="habit-title-input" className="text-[12px] font-bold text-neutral-600 block mb-1">
              Habit to break
            </label>
            <input
              id="habit-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              placeholder="e.g. No Doomscrolling, No Sugar..."
              maxLength={40}
              className="w-full h-12 rounded-2xl bg-white border border-neutral-200/90 px-4 text-[15px] font-medium text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
              required
            />
            {titleError && (
              <p className="mt-1 text-[12px] font-semibold text-rose-600">{titleError}</p>
            )}
          </div>

          <div>
            <label htmlFor="habit-note-input" className="text-[12px] font-bold text-neutral-600 block mb-1">
              Why I’m breaking this (optional)
            </label>
            <input
              id="habit-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Short reminder for tough moments..."
              maxLength={90}
              className="w-full h-11 rounded-2xl bg-white border border-neutral-200/90 px-4 text-[14px] text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
        </div>

        {/* Minimal Smooth Vertical Wheel Time Picker */}
        <div className="px-5 mt-4">
          <p className="text-[12px] font-bold text-neutral-600 block mb-1.5">
            Timer start time
          </p>
          <ModernTimePicker valueMs={startedAtMs} onChangeMs={setStartedAtMs} />
        </div>

        {/* 36 Light Pastel Colors Picker */}
        <div className="px-5 mt-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[12px] font-bold text-neutral-600">
              Bar color ({PASTEL_COLORS.length} light pastels)
            </label>
            <span className="text-[11.5px] font-semibold text-neutral-500">
              {selectedColor.name}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-2.5 bg-white rounded-3xl p-3 border border-neutral-200/75">
            {PASTEL_COLORS.map((c) => {
              const active = c.id === colorId;
              return (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => {
                    hapticTap();
                    setColorId(c.id);
                  }}
                  className={`h-9 w-full rounded-xl transition-transform flex items-center justify-center active:scale-90 ${
                    active ? 'ring-2 ring-[#171717] ring-offset-2 scale-105' : 'border border-black/5'
                  }`}
                  style={{ backgroundColor: c.fill }}
                >
                  {active && (
                    <Check className="w-4 h-4 stroke-[3]" style={{ color: c.iconTint }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Icon Picker — Uniform Tabler vector icons with category filter */}
        <div className="px-5 mt-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[12px] font-bold text-neutral-600">
              Habit icon
            </label>
            <span className={`text-[11px] font-semibold ${icon === 'flame' ? 'text-rose-600' : 'text-neutral-500'}`}>
              {icon === 'flame'
                ? previewDays >= 9
                  ? 'Red Flame active!'
                  : 'Fire • Red Flame at Day 9'
                : getHabitIconOption(icon).label}
            </span>
          </div>

          <div className="bg-white rounded-3xl p-3 border border-neutral-200/75 space-y-2.5">
            {/* Category filter pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {HABIT_ICON_CATEGORIES.map((cat) => {
                const selected = iconCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setIconCategory(cat.id);
                    }}
                    className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-bold transition active:scale-95 ${
                      selected
                        ? 'bg-[#171717] text-white shadow-sm'
                        : 'bg-neutral-100/90 text-neutral-600 hover:bg-neutral-200/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Crisp uniform 6-column icon grid */}
            <div className="grid grid-cols-6 gap-2">
              {HABIT_ICONS.filter(
                (opt) => iconCategory === 'all' || opt.category === iconCategory
              ).map(({ id, label }) => {
                const active = id === icon;
                return (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={active}
                    onClick={() => {
                      hapticTap();
                      setIcon(id);
                    }}
                    className={`h-11 w-full rounded-2xl flex items-center justify-center transition-all active:scale-90 ${
                      active
                        ? 'bg-[#171717] text-white shadow-[0_6px_14px_rgba(23,23,23,0.22)] scale-[1.03]'
                        : 'bg-[#F6F6F5] text-neutral-700 hover:bg-neutral-200/60 border border-black/[0.03]'
                    }`}
                  >
                    <HabitIconGlyph
                      icon={id}
                      days={id === 'flame' ? previewDays : 0}
                      strokeWidth={active ? 2.1 : 1.85}
                      className="w-[22px] h-[22px]"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mascot encouragement + Save button */}
        <div className="px-5 mt-5 mb-2 flex items-center gap-3">
          <CloudBallMascot variant="focused" size={58} showMotionLines={false} />
          <button
            type="submit"
            className="flex-1 h-14 rounded-full bg-[#171717] text-white text-[15.5px] font-bold shadow-[0_12px_24px_rgba(23,23,23,0.18)] active:scale-[0.98] transition"
          >
            {editingHabit ? 'Save changes' : 'Start live timer'}
          </button>
        </div>
        </div>
      </form>
    </div>
  );
};
