import React from 'react';
import { BookOpen, Droplets, Plus, Sparkles } from 'lucide-react';
import type { CharacterGender } from '../config/evolution';
import {
  computeLoadOutPhase,
  getLoadOutPreset,
  type LoadOutHabit,
} from '../config/loadOut';
import {
  LOAD_OUT_BODY_TEMPLATES,
  type LoadOutBodyTemplateId,
} from '../config/loadOutBodyTemplates';
import { hapticTap } from '../utils/haptics';
import { LoadOutBodyFigure } from './LoadOutBodyFigure';

interface LoadOutViewProps {
  items: LoadOutHabit[];
  gender: CharacterGender;
  bodyTemplate: LoadOutBodyTemplateId;
  isSandboxOnly: boolean;
  isBeta?: boolean;
  onChangeGender: (gender: CharacterGender) => void;
  onChangeBodyTemplate: (tpl: LoadOutBodyTemplateId) => void;
  onOpenAdd: () => void;
  onOpenWhy21: () => void;
  onSelectItem: (item: LoadOutHabit) => void;
}

export const LoadOutView: React.FC<LoadOutViewProps> = ({
  items,
  gender,
  bodyTemplate,
  isSandboxOnly,
  isBeta = false,
  onChangeGender,
  onChangeBodyTemplate,
  onOpenAdd,
  onOpenWhy21,
  onSelectItem,
}) => {
  const activeCount = items.length;
  const pureCount = items.filter((it) => it.days >= 42).length;

  return (
    <div className="px-4 pt-1 pb-32 space-y-3.5 animate-fade-pop">
      {/* Compact Load Out banner + Boy/Girl preview toggle */}
      <div className="rounded-2xl bg-[#F4F8FC] border border-sky-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <p className="text-[12px] font-extrabold text-slate-900 truncate">
              {isSandboxOnly ? 'Load Out • Admin Preview' : 'Load Out • 21+21d'}
            </p>
            {!isSandboxOnly && isBeta && (
              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-sky-100 border border-sky-200/90 text-[8.5px] font-extrabold uppercase tracking-wide text-sky-800 leading-none">
                Beta
              </span>
            )}
          </div>
          <p className="text-[10.5px] font-medium text-slate-600 truncate mt-0.5">
            {!isSandboxOnly && isBeta
              ? '21d drain → 21d pure water • Saved on device'
              : '21d drain bad habit → 21d fill pure water'}
          </p>
        </div>

        {/* Boy / Girl live silhouette switcher */}
        <div
          className="inline-flex items-center rounded-full bg-white border border-slate-200/90 p-0.5 shrink-0"
          role="group"
          aria-label="Preview body type"
        >
          {(['boy', 'girl'] as const).map((g) => {
            const active = gender === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => {
                  hapticTap();
                  onChangeGender(g);
                }}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'boy' ? 'Boy' : 'Girl'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 6-Template Body Style Switcher (Classic, Athletic, Soft, Chibi, Zen, Hero) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {LOAD_OUT_BODY_TEMPLATES.map((tpl) => {
          const active = tpl.id === bodyTemplate;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                hapticTap();
                onChangeBodyTemplate(tpl.id);
              }}
              className={`shrink-0 h-7 px-3 rounded-full text-[11px] font-bold border transition active:scale-95 ${
                active
                  ? 'bg-[#171717] border-[#171717] text-white'
                  : 'bg-white border-slate-200/90 text-slate-600'
              }`}
            >
              {tpl.label}
            </button>
          );
        })}
      </div>

      {/* Tiny summary strip + quick Why 21? & Add triggers */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 whitespace-nowrap min-w-0">
          <span>{activeCount} active</span>
          {pureCount > 0 && (
            <>
              <span className="text-neutral-300">•</span>
              <span className="text-sky-700">{pureCount} pure</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenWhy21();
            }}
            aria-label="Why 21 days science guide"
            className="h-8 px-2.5 rounded-full bg-[#F3E8FF] border border-purple-200/90 text-[#581C87] text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Why 21?
          </button>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenAdd();
            }}
            className="h-8 px-3 rounded-full bg-[#171717] text-white text-[11.5px] font-bold inline-flex items-center gap-1 active:scale-95 transition shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* 2-Column Portrait Silhouette Grid (faithful to owner's sketch) */}
      {items.length === 0 ? (
        <div className="mt-4 rounded-[28px] bg-[#FAF9F6] border border-neutral-200/75 p-6 text-center flex flex-col items-center">
          <LoadOutBodyFigure
            presetId="pizza"
            gender={gender}
            templateId={bodyTemplate}
            days={21}
            size="md"
          />
          <h2 className="font-serif text-[23px] text-[#171717] mt-2">
            Start a Load Out
          </h2>
          <p className="text-[12.5px] text-neutral-600 mt-1 max-w-[250px] leading-relaxed">
            Pick a habit like Pizza or Instagram. Drain it for 21 days, then refill with pure water.
          </p>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenAdd();
            }}
            className="mt-4 h-10 px-5 rounded-full bg-[#171717] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Choose first Load Out
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const preset = getLoadOutPreset(item.presetId);
            const info = computeLoadOutPhase(item.days);

            const pillStyle: React.CSSProperties =
              info.phase === 'pure'
                ? { backgroundColor: '#E0F2FE', color: '#0369A1', borderColor: '#7DD3FC' }
                : info.phase === 'water'
                  ? { backgroundColor: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' }
                  : info.phase === 'cleared'
                    ? { backgroundColor: '#ECFDF5', color: '#047857', borderColor: '#A7F3D0' }
                    : {
                        backgroundColor: preset.pillBg,
                        color: preset.pillText,
                        borderColor: 'rgba(15, 23, 42, 0.08)',
                      };

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onSelectItem(item);
                }}
                className="group rounded-[26px] bg-white border-[1.5px] border-slate-200/90 p-2.5 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.22)] flex flex-col items-center gap-2.5 active:scale-[0.97] transition text-left"
              >
                {/* Soft cool inner frame matching owner's sketch */}
                <div
                  className={`w-full rounded-[20px] pt-3 pb-2 flex items-center justify-center overflow-hidden ${
                    info.phase === 'pure'
                      ? 'bg-gradient-to-b from-[#EAF6FF] to-[#DFF0FF]'
                      : info.phase === 'cleared'
                        ? 'bg-gradient-to-b from-[#F2FBF7] to-[#EBF6F2]'
                        : 'bg-[#EEF3F8]'
                  }`}
                >
                  <LoadOutBodyFigure
                    presetId={item.presetId}
                    gender={gender}
                    templateId={bodyTemplate}
                    days={item.days}
                    dropAnimNonce={item.dropAnimNonce}
                    size="sm"
                  />
                </div>

                {/* Rounded pill label underneath body (matches sketch bottom bar) */}
                <div
                  className="w-full rounded-[14px] border px-2.5 py-2 flex items-center justify-between gap-1.5 min-w-0"
                  style={pillStyle}
                >
                  <span className="text-[12px] font-extrabold truncate leading-none">
                    {item.title}
                  </span>
                  <span className="text-[10.5px] font-bold shrink-0 leading-none opacity-90">
                    {info.pillLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact legend explaining the 21+21 cycle */}
      <div className="pt-1 flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 text-[10.5px] font-semibold text-neutral-500">
        <span>Day 0–20: Drain out</span>
        <span>•</span>
        <span>Day 21: Empty</span>
        <span>•</span>
        <span>Day 22–42: Pure water</span>
      </div>
    </div>
  );
};
