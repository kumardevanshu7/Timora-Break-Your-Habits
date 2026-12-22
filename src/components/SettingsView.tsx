import React, { useEffect, useRef } from 'react';
import {
  DownloadCloud,
  FastForward,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { MASCOT_LABELS, SAIYAN_FORM_META } from '../config/mascotAssets';
import { LEVEL_STAGES } from '../config/levels';
import { OVERALL_LEVEL_STAGES } from '../config/overallLevels';
import type { MascotVariant, SaiyanForm } from '../types';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface SettingsViewProps {
  demoMode: boolean;
  isSuperSaiyanLogo: boolean;
  activeForm: SaiyanForm;
  reminderEnabled: boolean;
  reminderTime: string;
  hasAvailableUpdate: boolean;
  availableVersionName?: string;
  installedVersionName: string;
  highlightOtaSignal: number;
  onCheckForUpdate: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onSelectForm: (form: SaiyanForm, showPopup?: boolean) => void;
  onChangeReminder: (enabled: boolean, time?: string) => void;
  onReplayOnboarding: () => void;
  onResetSamples: () => void;
  onClearAll: () => void;
}

const ALL_VARIANTS: MascotVariant[] = [
  'happy',
  'sleepy',
  'hanging',
  'cheer',
  'proud',
  'comfort',
  'zen',
  'focused',
  'empty',
  'archiveEmpty',
  'delete',
  'allDone',
  'reminder',
  'rateUs',
  'saiyan',
  'ssj2',
  'ssj3',
  'ssjBlue',
  'ssjRose',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  demoMode,
  isSuperSaiyanLogo,
  activeForm,
  reminderEnabled,
  reminderTime,
  hasAvailableUpdate,
  availableVersionName,
  installedVersionName,
  highlightOtaSignal,
  onCheckForUpdate,
  onToggleDemoMode,
  onSelectForm,
  onChangeReminder,
  onReplayOnboarding,
  onResetSamples,
  onClearAll,
}) => {
  const otaTileRef = useRef<HTMLButtonElement | null>(null);
  const [otaHighlighted, setOtaHighlighted] = React.useState(false);

  useEffect(() => {
    if (highlightOtaSignal <= 0) return;
    let rafId = 0;
    let scrollTimer: number | null = null;
    let clearTimer: number | null = null;

    rafId = requestAnimationFrame(() => {
      scrollTimer = window.setTimeout(() => {
        otaTileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setOtaHighlighted(true);
        clearTimer = window.setTimeout(() => setOtaHighlighted(false), 2800);
      }, 60);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
    };
  }, [highlightOtaSignal]);

  const effectiveForm: SaiyanForm =
    activeForm !== 'none'
      ? activeForm
      : isSuperSaiyanLogo
        ? 'ssj1'
        : 'none';
  const meta = effectiveForm !== 'none' ? SAIYAN_FORM_META[effectiveForm] : null;

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Brand card — evolves across all 5 Saiyan forms! */}
      <div
        className={`rounded-[26px] border p-4 shadow-card flex items-center justify-between gap-3 ${
          meta ? `${meta.barClass} ${meta.borderClass}` : 'bg-white border-neutral-200/70'
        }`}
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
            Arigato Labs
          </p>
          <h2 className="font-serif text-[28px] leading-tight text-[#171717]">Timora</h2>
          <p className="text-[12.5px] text-neutral-600 mt-0.5">
            {meta ? `${meta.label} ⚡ • v2.0` : '19 Custom Flame Mascots • v2.0'}
          </p>
        </div>
        <CloudBallMascot
          variant={meta ? meta.variant : 'happy'}
          saiyanForm={effectiveForm}
          size={86}
        />
      </div>

      {/* Daily Reminder Card using `flame-reminder.png`! */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFBEB] via-[#FFFFFF] to-[#EFF8FF] border border-amber-200/70 p-4 shadow-card flex items-center gap-3">
        <CloudBallMascot variant="reminder" size={76} staticPose={!reminderEnabled} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-bold text-[#171717]">Daily Reminder</p>
            <button
              type="button"
              role="switch"
              aria-checked={reminderEnabled}
              onClick={() => {
                hapticTap();
                onChangeReminder(!reminderEnabled);
              }}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                reminderEnabled ? 'bg-[#62DC87]' : 'bg-neutral-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-[11.5px] text-neutral-500 mt-0.5">
            Gentle check-in nudge to protect your streak.
          </p>
          {reminderEnabled && (
            <div className="mt-2 inline-flex items-center gap-2 bg-white border border-neutral-200 rounded-full px-3 py-1">
              <span className="text-[11px] font-bold text-neutral-400">Time</span>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => onChangeReminder(true, e.target.value)}
                className="text-[12.5px] font-bold text-[#171717] bg-transparent focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Quick Form Showcase Switcher (All 5 Saiyan Aura Forms!) */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        <div className="flex items-center gap-2 mb-2.5">
          <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
          <h3 className="text-[14px] font-bold text-[#171717]">
            Live Saiyan Form Preview
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'none', label: 'Base Blue' },
              { id: 'ssj1', label: 'SSJ 1' },
              { id: 'ssj2', label: 'SSJ 2' },
              { id: 'ssj3', label: 'SSJ 3' },
              { id: 'blue', label: 'Blue' },
              { id: 'rose', label: 'Rosé' },
            ] as Array<{ id: SaiyanForm; label: string }>
          ).map((f) => {
            const active = effectiveForm === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onSelectForm(f.id, f.id !== 'none');
                }}
                className={`h-9 rounded-xl text-[12px] font-bold transition active:scale-95 border ${
                  active
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-[#FAF9F6] text-neutral-700 border-neutral-200/80'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* App Controls */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 divide-y divide-neutral-100 shadow-card overflow-hidden">
        {/* In-App OTA Update Tile (with smooth scroll target, green dot, & 2.8s highlight) */}
        <button
          ref={otaTileRef}
          type="button"
          onClick={() => {
            hapticTap();
            onCheckForUpdate();
          }}
          className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-all duration-500 border-2 ${
            otaHighlighted
              ? 'border-emerald-400 bg-emerald-50/90'
              : 'border-transparent active:bg-neutral-50'
          }`}
        >
          <div className="flex items-center gap-3 text-left min-w-0">
            <span className="relative w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <DownloadCloud className="w-5 h-5" />
              {hasAvailableUpdate && (
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-semibold text-[#171717]">
                {hasAvailableUpdate && availableVersionName
                  ? `Update Available • v${availableVersionName}`
                  : 'App Updates (OTA)'}
              </p>
              <p className="text-[12px] text-neutral-500 truncate">
                {hasAvailableUpdate
                  ? 'Tap to view changes & install'
                  : `Installed v${installedVersionName} • Check mirrors`}
              </p>
            </div>
          </div>
          <span
            className={`text-[11.5px] font-bold shrink-0 px-2.5 py-1 rounded-full ${
              hasAvailableUpdate
                ? 'bg-emerald-500 text-white'
                : 'text-neutral-400'
            }`}
          >
            {hasAvailableUpdate ? 'Update' : 'Check'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onReplayOnboarding();
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <PlayCircle className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-[#171717]">
                Replay Intro Animation
              </p>
              <p className="text-[12px] text-neutral-500">
                Line-draw journey & animated flame cast
              </p>
            </div>
          </div>
          <span className="text-[12px] font-bold text-neutral-400">Play</span>
        </button>

        <div className="w-full px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <FastForward className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-[#171717]">
                Demo +1 Day Tester
              </p>
              <p className="text-[12px] text-neutral-500">
                Test 7→50→100 day forms & Lv 1→10
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            onClick={() => {
              hapticTap();
              onToggleDemoMode(!demoMode);
            }}
            className={`w-12 h-7 rounded-full p-0.5 transition-colors ${
              demoMode ? 'bg-[#62DC87]' : 'bg-neutral-300'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                demoMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onResetSamples();
          }}
          className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-neutral-50 transition"
        >
          <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-[#171717]">
              Restore Sample Habits
            </p>
            <p className="text-[12px] text-neutral-500">
              Loads habits at 0d, 5d, 7d, 10d, 15d & 49d
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onClearAll();
          }}
          className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-neutral-50 transition"
        >
          <span className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-rose-700">
              Clear All Habits
            </p>
            <p className="text-[12px] text-neutral-500">
              Preview Detective empty screen
            </p>
          </div>
        </button>
      </div>

      {/* Exact level ladders */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-[13.5px] font-bold text-[#171717]">
              Habit Bar Ladder (Same Bar Grows)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LEVEL_STAGES.map((s) => (
              <span
                key={s.index}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  s.index === 7
                    ? 'saiyan-bar-gradient border-amber-400 text-amber-950'
                    : 'bg-[#F7F6F2] border-neutral-200 text-neutral-700'
                }`}
              >
                {s.shortLabel}: {s.targetDays}d
              </span>
            ))}
          </div>
        </div>
        <div className="pt-2 border-t border-neutral-100">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-sky-500" />
            <h3 className="text-[13.5px] font-bold text-[#171717]">
              Overall Top-5 Ladder (Any 5 Habits)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {OVERALL_LEVEL_STAGES.map((s) => (
              <span
                key={s.level}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  s.level === 10
                    ? 'saiyan-bar-gradient border-amber-400 text-amber-950'
                    : 'bg-[#F4F9FF] border-sky-100 text-[#0F2540]'
                }`}
              >
                L{s.level}: 5×{s.targetDays}d
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Support / Rate Us card using `flame-rate-us.png`! */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFDF2] via-[#FFFFFF] to-[#FFF7ED] border border-amber-200/80 p-4 shadow-card flex items-center gap-3">
        <CloudBallMascot variant="rateUs" size={78} />
        <div className="flex-1 min-w-0">
          <p className="text-[14.5px] font-bold text-[#171717]">Loving Timora?</p>
          <p className="text-[12px] text-neutral-500 mt-0.5 leading-snug">
            Every clean day builds real strength. Share Timora with a friend on the same journey!
          </p>
          <div className="mt-2 inline-flex items-center gap-1 text-amber-500">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-500" />
            ))}
          </div>
        </div>
      </div>

      {/* Complete 19-Mascot Animated Cast Gallery */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        <div className="mb-3">
          <h3 className="text-[14.5px] font-bold text-[#171717]">
            Your 19 Flame Mascots (Live Animated)
          </h3>
          <p className="text-[11.5px] text-neutral-500">
            All true-alpha transparent PNGs from <code className="text-[10.5px]">public/mascot/</code>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ALL_VARIANTS.map((v) => {
            const isForm =
              v === 'saiyan' ||
              v === 'ssj2' ||
              v === 'ssj3' ||
              v === 'ssjBlue' ||
              v === 'ssjRose';
            return (
              <div
                key={v}
                className={`rounded-2xl p-2.5 border flex flex-col items-center text-center overflow-hidden ${
                  v === 'ssjBlue'
                    ? 'bg-cyan-50/70 border-cyan-200'
                    : v === 'ssjRose'
                      ? 'bg-pink-50/70 border-pink-200'
                      : isForm
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-[#FAF9F6] border-neutral-200/60'
                }`}
              >
                <div className="py-1.5">
                  <CloudBallMascot variant={v} size={74} />
                </div>
                <p className="text-[11.5px] font-bold text-[#171717] mt-1 leading-tight">
                  {MASCOT_LABELS[v].title}
                </p>
                <p className="text-[10px] text-neutral-500 leading-tight mt-0.5">
                  {MASCOT_LABELS[v].usedIn}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
