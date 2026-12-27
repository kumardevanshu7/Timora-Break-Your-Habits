import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { CharacterGender } from '../config/evolution';
import {
  LOAD_OUT_CATEGORIES,
  LOAD_OUT_PRESETS,
  getLoadOutPreset,
  type LoadOutCategory,
} from '../config/loadOut';
import type { LoadOutBodyTemplateId } from '../config/loadOutBodyTemplates';
import { HabitVectorIcon } from '../config/tablerIcons';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import { LoadOutBodyFigure } from './LoadOutBodyFigure';

interface AddLoadOutModalProps {
  open: boolean;
  gender: CharacterGender;
  bodyTemplate: LoadOutBodyTemplateId;
  existingPresetIds: string[];
  onClose: () => void;
  onAdd: (presetId: string) => void;
}

export const AddLoadOutModal: React.FC<AddLoadOutModalProps> = ({
  open,
  gender,
  bodyTemplate,
  existingPresetIds,
  onClose,
  onAdd,
}) => {
  const [category, setCategory] = useState<LoadOutCategory>('food');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('pizza');
  const [previewNonce, setPreviewNonce] = useState(1);

  useModalEffects(open, onClose);
  const { sheetStyle, backdropStyle, onSheetTransitionEnd, handleTouchProps, bodyScrollTouchHandlers } =
    useSheetDragClose({ onClose });

  useEffect(() => {
    if (open) {
      setCategory('food');
      setSelectedPresetId('pizza');
      setPreviewNonce((n) => n + 1);
    }
  }, [open]);

  if (!open) return null;

  const visiblePresets = LOAD_OUT_PRESETS.filter((p) => p.category === category);
  const selectedPreset = getLoadOutPreset(selectedPresetId);
  const alreadyAdded = existingPresetIds.includes(selectedPresetId);

  const handleSelectCategory = (cat: LoadOutCategory) => {
    hapticTap();
    setCategory(cat);
    const first = LOAD_OUT_PRESETS.find((p) => p.category === cat);
    if (first) {
      setSelectedPresetId(first.id);
      setPreviewNonce((n) => n + 1);
    }
  };

  const handlePickPreset = (presetId: string) => {
    hapticTap();
    setSelectedPresetId(presetId);
    setPreviewNonce((n) => n + 1);
  };

  const handleConfirm = () => {
    hapticSuccess();
    onAdd(selectedPresetId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      style={backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Load Out habit"
    >
      <div
        className="w-full max-w-[460px] max-h-[90vh] bg-white rounded-t-[30px] shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        style={{
          ...sheetStyle,
          paddingBottom: 'calc(var(--sab) + 18px)',
        }}
        onTransitionEnd={onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center touch-none" {...handleTouchProps}>
          <span className="w-10 h-1.5 rounded-full bg-neutral-200" />
        </div>

        {/* Header */}
        <div className="px-5 pb-3 flex items-center justify-between gap-2 touch-none" {...handleTouchProps}>
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-sky-700">
              Load Out • 21+21 Days
            </p>
            <h2 className="font-serif text-[23px] text-[#171717] leading-tight">
              Choose habit to drain
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700 active:scale-95 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 space-y-4" {...bodyScrollTouchHandlers}>
          {/* Live body fill preview */}
          <div className="rounded-[24px] bg-[#EEF3F8] border border-slate-200/80 px-4 py-3 flex items-center gap-4">
            <div className="shrink-0">
              <LoadOutBodyFigure
                presetId={selectedPresetId}
                gender={gender}
                templateId={bodyTemplate}
                days={0}
                dropAnimNonce={previewNonce}
                size="sm"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold"
                style={{ backgroundColor: selectedPreset.pillBg, color: selectedPreset.pillText }}
              >
                <HabitVectorIcon id={selectedPreset.icon} className="w-3.5 h-3.5" />
                {selectedPreset.label}
              </span>
              <p className="text-[13px] font-bold text-slate-900 leading-snug">
                Day 0 starts full, then drains out over 21 days.
              </p>
              <p className="text-[11.5px] text-slate-600 leading-snug">
                After Day 21, pure blue water fills your body up to Day 42.
              </p>
            </div>
          </div>

          {/* 3 Category tabs */}
          <div className="flex gap-1.5 bg-[#F4F4F5] p-1 rounded-full">
            {LOAD_OUT_CATEGORIES.map((cat) => {
              const active = cat.id === category;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`flex-1 h-9 rounded-full text-[12px] font-bold transition ${
                    active ? 'bg-[#171717] text-white shadow-xs' : 'text-neutral-600'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Selectable item tiles */}
          <div className="grid grid-cols-3 gap-2.5 pb-1">
            {visiblePresets.map((preset) => {
              const selected = preset.id === selectedPresetId;
              const isInList = existingPresetIds.includes(preset.id);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePickPreset(preset.id)}
                  className={`rounded-2xl border-[1.5px] p-3 flex flex-col items-center gap-1.5 active:scale-95 transition ${
                    selected
                      ? 'border-[#171717] bg-[#171717]/[0.03] shadow-xs'
                      : 'border-neutral-200/80 bg-white'
                  }`}
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: preset.pillBg, color: preset.iconTint }}
                  >
                    <HabitVectorIcon id={preset.icon} className="w-5 h-5" />
                  </span>
                  <span className="text-[11.5px] font-bold text-[#171717] leading-tight text-center">
                    {preset.label}
                  </span>
                  {isInList && (
                    <span className="text-[9.5px] font-bold text-neutral-500 leading-none">
                      Added
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky CTA */}
        <div className="px-5 pt-3">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full h-12 rounded-full bg-[#171717] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            {alreadyAdded
              ? `Add another ${selectedPreset.label} (21+21d)`
              : `Fill Body & Start (21+21d)`}
          </button>
        </div>
      </div>
    </div>
  );
};
