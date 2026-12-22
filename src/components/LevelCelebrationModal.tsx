import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Zap, X } from 'lucide-react';
import { CloudBallMascot } from './CloudBallMascot';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { CelebrationPayload } from '../types';
import { hapticLevelUp } from '../utils/haptics';

interface LevelCelebrationModalProps {
  payload: CelebrationPayload | null;
  onClose: () => void;
}

/**
 * Dramatic modal overlay triggered when a habit crosses a cumulative milestone:
 * 7 -> 9 (Lv 1), 9 -> 11 (Lv 2), 11 -> 17 (Lv 3), 17 -> 21 (Lv 4),
 * 21 -> 37 (Lv 5), 37 -> 43 (Lv 6), and Day 50 -> SUPER SAIYAN UNLOCKED!
 */
export const LevelCelebrationModal: React.FC<LevelCelebrationModalProps> = ({
  payload,
  onClose,
}) => {
  useEffect(() => {
    if (!payload) return;
    hapticLevelUp();

    const isSSJ = payload.isSuperSaiyanUnlock;
    const end = Date.now() + (isSSJ ? 1800 : 900);
    const colors = isSSJ
      ? ['#FDE047', '#FBBF24', '#F59E0B', '#FFFFFF', '#38BDF8']
      : [payload.colorHex, '#A8F2BE', '#C2EAFF', '#FFD2BF', '#FFF4A3'];

    const burst = () => {
      confetti({
        particleCount: isSSJ ? 28 : 18,
        angle: 60,
        spread: 68,
        origin: { x: 0.1, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: isSSJ ? 28 : 18,
        angle: 120,
        spread: 68,
        origin: { x: 0.9, y: 0.65 },
        colors,
      });
      if (Date.now() < end) {
        requestAnimationFrame(burst);
      }
    };
    burst();
  }, [payload]);

  if (!payload) return null;

  const isSSJ = payload.isSuperSaiyanUnlock;
  const isOverall = payload.kind === 'overall';
  const activeForm = payload.saiyanForm && payload.saiyanForm !== 'none'
    ? payload.saiyanForm
    : isSSJ
      ? 'ssj1'
      : 'none';
  const formMeta = activeForm !== 'none' ? SAIYAN_FORM_META[activeForm] : null;
  const isBlue = activeForm === 'blue';
  const isRose = activeForm === 'rose';

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-6 ${
        isBlue
          ? 'bg-gradient-to-b from-sky-950/88 via-slate-950/85 to-cyan-950/92 backdrop-blur-md'
          : isRose
            ? 'bg-gradient-to-b from-rose-950/88 via-neutral-950/85 to-pink-950/92 backdrop-blur-md'
            : isSSJ
              ? 'bg-gradient-to-b from-amber-950/88 via-neutral-950/85 to-amber-950/92 backdrop-blur-md'
              : 'bg-neutral-950/45 backdrop-blur-sm'
      }`}
      onClick={onClose}
    >
      {/* Anime radial energy rays behind Saiyan modal */}
      {isSSJ && (
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            background: isBlue
              ? 'repeating-conic-gradient(from 0deg, rgba(103,232,249,0.45) 0deg 8deg, transparent 8deg 22deg)'
              : isRose
                ? 'repeating-conic-gradient(from 0deg, rgba(244,114,182,0.45) 0deg 8deg, transparent 8deg 22deg)'
                : 'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.45) 0deg 8deg, transparent 8deg 22deg)',
          }}
        />
      )}

      <div
        className={`relative w-full max-w-[340px] rounded-[32px] p-7 text-center animate-fade-pop overflow-hidden ${
          isBlue
            ? 'bg-gradient-to-b from-[#061826] via-[#082438] to-[#04121E] border-2 border-cyan-300/80 shadow-[0_0_60px_rgba(34,211,238,0.5)] text-white'
            : isRose
              ? 'bg-gradient-to-b from-[#240717] via-[#340921] to-[#1A0510] border-2 border-pink-300/80 shadow-[0_0_60px_rgba(244,114,182,0.5)] text-white'
              : isSSJ
                ? 'bg-gradient-to-b from-[#1C1606] via-[#2A1F04] to-[#171203] border-2 border-amber-300/80 shadow-[0_0_60px_rgba(251,191,36,0.55)] text-white animate-saiyan-shake'
                : 'bg-[#FBFBF9] border border-neutral-200/80 shadow-2xl text-[#171717]'
        }`}
        style={isSSJ && !isBlue && !isRose ? { animationIterationCount: 3 } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration"
          className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition ${
            isSSJ
              ? 'bg-white/15 text-amber-100 hover:bg-white/25'
              : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Pill eyebrow */}
        <div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold tracking-widest uppercase mb-4 ${
            isSSJ
              ? 'bg-amber-300 text-amber-950 shadow-[0_0_16px_rgba(253,224,71,0.75)]'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {isSSJ ? (
            <>
              <Zap className="w-3.5 h-3.5 fill-amber-950" />
              {isOverall ? 'OVERALL LV 10 • AWAKENED' : 'DAY 50 • AWAKENED'}
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              {isOverall
                ? `Overall Level ${payload.overallLevel} Cleared`
                : `${payload.level.label} Unlocked`}
            </>
          )}
        </div>

        {/* Mascot centerpiece */}
        <div className="flex justify-center my-2">
          <CloudBallMascot
            variant={formMeta ? formMeta.variant : 'cheer'}
            saiyanForm={activeForm}
            size={isSSJ ? 168 : 146}
            showMotionLines={false}
          />
        </div>

        {/* Headline */}
        <h2
          className={`font-serif leading-[1.08] tracking-[-0.02em] mt-3 ${
            isBlue
              ? 'text-[32px] text-cyan-200'
              : isRose
                ? 'text-[32px] text-pink-200'
                : isSSJ
                  ? 'text-[34px] text-amber-200'
                  : 'text-[30px] text-[#171717]'
          }`}
        >
          {formMeta
            ? `${formMeta.label}\nUnlocked!`
            : isOverall
              ? `Overall Lv ${payload.overallLevel}!`
              : `Now for ${payload.level.targetDays} days!`}
        </h2>

        {/* Habit badge */}
        <p
          className={`mt-2.5 text-[14px] font-semibold ${
            isSSJ ? 'text-amber-100/90' : 'text-neutral-600'
          }`}
        >
          {payload.habitTitle}
        </p>

        {/* Cumulative jump pill (never resets to 1!) */}
        {isSSJ ? (
          <div className="mt-4 rounded-2xl bg-amber-400/15 border border-amber-300/40 px-4 py-3 text-[13px] font-medium text-amber-100">
            {isOverall ? (
              <>
                5 habits reached <span className="font-extrabold text-amber-300">75+ days</span>.
                Your Timora logo transformed from bluish-white into golden Super Saiyan yellow!
              </>
            ) : (
              <>
                Power level <span className="font-extrabold text-amber-300">50 / 50</span> complete.
                Your habit bar now glows in permanent golden Super Saiyan aura.
              </>
            )}
          </div>
        ) : isOverall ? (
          <div className="mt-4 rounded-2xl bg-sky-50 border border-sky-200/80 px-4 py-3 text-[13px] font-bold text-[#0F2540]">
            Any 5 habits reached {payload.overallTargetDays} days!
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white border border-neutral-200/80 px-4 py-3 flex items-center justify-center gap-2 text-[13.5px] font-bold text-[#171717]">
            <span className="text-neutral-400">{payload.level.prevTargetDays}d</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[12px]">
              +{payload.level.addedDays} days added
            </span>
            <span className="text-[#171717]">→ {payload.level.targetDays}d</span>
          </div>
        )}

        <p
          className={`mt-3 text-[12.5px] leading-relaxed ${
            isSSJ ? 'text-amber-100/75' : 'text-neutral-500'
          }`}
        >
          {isSSJ
            ? isOverall
              ? 'All ten overall levels conquered — golden aura shines across your top bar.'
              : 'Fifty days of pure discipline — every craving lost its hold.'
            : isOverall
              ? 'Keep climbing toward Overall Level 10 to unlock the golden Super Saiyan logo ⚡'
              : payload.level.tagline}
        </p>

        <button
          type="button"
          onClick={onClose}
          className={`mt-6 w-full h-13 py-3.5 rounded-full text-[15px] font-bold active:scale-[0.97] transition ${
            isSSJ
              ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-amber-950 shadow-[0_8px_24px_rgba(251,191,36,0.45)]'
              : 'bg-[#171717] text-white'
          }`}
        >
          {isSSJ ? 'Feel the Aura ⚡' : 'Keep climbing!'}
        </button>
      </div>
    </div>
  );
};
