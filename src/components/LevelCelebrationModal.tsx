import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Flame, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import {
  getEvolutionStageForLevel,
  type CharacterGender,
} from '../config/evolution';
import { SAIYAN_FORM_META } from '../config/mascotAssets';
import type { CelebrationPayload } from '../types';
import { assetUrl } from '../utils/assetUrl';
import { hapticLevelUp } from '../utils/haptics';
import { CloudBallMascot } from './CloudBallMascot';
import { EvolutionCharacter } from './EvolutionCharacter';
import { useModalEffects } from '../hooks/useModalEffects';

interface LevelCelebrationModalProps {
  payload: CelebrationPayload | null;
  gender: CharacterGender;
  onClose: () => void;
}

/**
 * Clean 2-burst celebration modal:
 * - For `kind === 'overall'`: celebrates Character Evolution (Lv 10, 20, ..., 100)
 *   showing the real evolved Boy/Girl artwork!
 * - For `kind === 'habit'`: celebrates Habit Bar level-up (7->9->...->50->70->90->120->150d)
 *   with accurate day badge and matching gold/cyan/rose colors.
 */
export const LevelCelebrationModal: React.FC<LevelCelebrationModalProps> = ({
  payload,
  gender,
  onClose,
}) => {
  const [flameAnimKey, setFlameAnimKey] = useState(0);
  const [flamePhaseDone, setFlamePhaseDone] = useState(false);
  const [flameImgFailed, setFlameImgFailed] = useState(false);

  useModalEffects(Boolean(payload), onClose);

  useEffect(() => {
    setFlameImgFailed(false);
  }, [payload?.habitId, flameAnimKey]);

  useEffect(() => {
    if (!payload?.isRedFlameUnlock) {
      setFlamePhaseDone(false);
      return;
    }
    setFlamePhaseDone(false);
    const doneTimer = window.setTimeout(() => setFlamePhaseDone(true), 3000);
    return () => window.clearTimeout(doneTimer);
  }, [payload, flameAnimKey]);

  useEffect(() => {
    if (!payload) return;
    hapticLevelUp();

    const isSSJ = payload.isSuperSaiyanUnlock;
    const isRedFlame = Boolean(payload.isRedFlameUnlock);
    const activeForm = payload.saiyanForm;
    const colors = isRedFlame
      ? ['#EF4444', '#F97316', '#FDE047', '#FFFFFF']
      : activeForm === 'blue'
        ? ['#67E8F9', '#38BDF8', '#0284C7', '#FFFFFF']
        : activeForm === 'rose'
          ? ['#F9A8D4', '#F472B6', '#DB2777', '#FFFFFF']
          : isSSJ
            ? ['#FDE047', '#FBBF24', '#F59E0B', '#FFFFFF']
            : [payload.colorHex, '#A8F2BE', '#C2EAFF', '#FFD2BF'];

    confetti({
      particleCount: isSSJ ? 22 : 16,
      angle: 65,
      spread: 58,
      startVelocity: 38,
      ticks: 130,
      gravity: 1.05,
      scalar: 0.9,
      disableForReducedMotion: true,
      origin: { x: 0.16, y: 0.62 },
      colors,
    });

    const t = window.setTimeout(() => {
      confetti({
        particleCount: isSSJ ? 18 : 12,
        angle: 115,
        spread: 58,
        startVelocity: 36,
        ticks: 120,
        gravity: 1.05,
        scalar: 0.85,
        disableForReducedMotion: true,
        origin: { x: 0.84, y: 0.62 },
        colors,
      });
    }, 260);

    return () => {
      window.clearTimeout(t);
      try {
        confetti.reset();
      } catch {
        // ignore in non-canvas environments
      }
    };
  }, [payload]);

  if (!payload) return null;

  const isSSJ = payload.isSuperSaiyanUnlock;
  const isRedFlame = Boolean(payload.isRedFlameUnlock);
  const isOverall = payload.kind === 'overall';
  const isEvoUnlock = Boolean(isOverall && payload.isEvolutionStageUnlock);
  const activeForm =
    payload.saiyanForm && payload.saiyanForm !== 'none'
      ? payload.saiyanForm
      : isSSJ
        ? 'ssj1'
        : 'none';
  const formMeta = activeForm !== 'none' ? SAIYAN_FORM_META[activeForm] : null;
  const isBlue = activeForm === 'blue';
  const isRose = activeForm === 'rose';
  const isMaxLegend100 = Boolean(isOverall && payload.habitId === 'evo-max-100');
  const overallEvo =
    isOverall && payload.overallLevel
      ? getEvolutionStageForLevel(payload.overallLevel)
      : null;

  const badgeClass = isRedFlame
    ? 'bg-red-100 text-red-700 border border-red-200'
    : isBlue
      ? 'bg-cyan-300 text-cyan-950'
      : isRose
        ? 'bg-pink-300 text-pink-950'
        : isSSJ
          ? 'bg-amber-300 text-amber-950 shadow-[0_0_16px_rgba(253,224,71,0.75)]'
          : 'bg-emerald-50 text-emerald-700 border border-emerald-200';

  const ctaClass = isRedFlame
    ? 'bg-gradient-to-r from-[#FF5252] via-[#EF4444] to-[#DC2626] text-white shadow-[0_10px_24px_rgba(239,68,68,0.38)]'
    : isBlue
      ? 'bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-400 text-cyan-950'
      : isRose
        ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-pink-400 text-pink-950'
        : isSSJ
          ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-amber-950 shadow-[0_8px_24px_rgba(251,191,36,0.45)]'
          : 'bg-[#171717] text-white';

  const evoTitle = overallEvo
    ? gender === 'girl'
      ? overallEvo.girlTitle
      : overallEvo.boyTitle
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level celebration"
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
                ? 'bg-gradient-to-b from-[#1C1606] via-[#2A1F04] to-[#171203] border-2 border-amber-300/80 shadow-[0_0_60px_rgba(251,191,36,0.55)] text-white'
                : 'bg-[#FBFBF9] border border-neutral-200/80 shadow-2xl text-[#171717]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration"
          className={`absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center transition`}
        >
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isSSJ
                ? 'bg-white/15 text-white hover:bg-white/25'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            <X className="w-4 h-4" />
          </span>
        </button>

        {/* Pill eyebrow */}
        <div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold tracking-widest uppercase mb-4 ${badgeClass}`}
        >
          {isRedFlame ? (
            <>
              <Flame className="w-3.5 h-3.5 fill-red-500 text-red-600" />
              {flamePhaseDone ? 'DAY 9 • RED FLAME UNLOCKED' : 'DAY 9 • IGNITING RED FLAME...'}
            </>
          ) : isSSJ ? (
            <>
              <Zap className="w-3.5 h-3.5 fill-current" />
              {isOverall
                ? `LV ${payload.overallLevel ?? 50} • EVOLUTION`
                : `DAY ${payload.newDays} • ${formMeta?.shortLabel.toUpperCase() ?? 'AWAKENED'}`}
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              {isOverall
                ? isEvoUnlock
                  ? `Lv ${payload.overallLevel} • Evolution Unlocked`
                  : `Level ${payload.overallLevel} • Level Up!`
                : `${payload.level.label} Unlocked`}
            </>
          )}
        </div>

        {/* Centerpiece: 3-Second Normal Flame -> Red Flame Morph, Evolved Character, or Mascot */}
        <div className="flex flex-col items-center justify-center my-2">
          {isRedFlame ? (
            <>
              <div
                key={flameAnimKey}
                className="relative w-[156px] h-[156px] flex items-center justify-center"
              >
                {/* Fiery shockwave ring */}
                <span
                  aria-hidden="true"
                  className="absolute inset-6 rounded-full border-4 border-red-500/80 animate-flame-shockwave pointer-events-none"
                />
                {/* Soft crimson ambient glow */}
                <span
                  aria-hidden="true"
                  className="absolute inset-4 rounded-full bg-red-400/25 blur-2xl animate-fire-glow pointer-events-none"
                />
                {/* Phase 1 (0 -> 1.8s): Normal orange flame charging up */}
                <div className="absolute inset-0 flex items-center justify-center animate-flame-normal-phase pointer-events-none">
                  <Flame className="w-[106px] h-[106px] text-orange-500 fill-amber-400 stroke-[1.6]" />
                </div>
                {/* Phase 2 (1.3s -> 3s): User's crisp Red Flame PNG bursting through */}
                <div className="absolute inset-0 flex items-center justify-center animate-flame-red-phase pointer-events-none">
                  {flameImgFailed ? (
                    <Flame className="w-[114px] h-[114px] text-red-500 fill-red-400 stroke-[1.6]" />
                  ) : (
                    <img
                      src={assetUrl('icons/flame.png')}
                      alt="Unlocked Red Flame"
                      onError={() => setFlameImgFailed(true)}
                      className="w-[126px] h-[126px] object-contain"
                    />
                  )}
                </div>
              </div>

              {/* 3-second transformation progress indicator */}
              <div className="w-40 h-1.5 rounded-full bg-orange-100 overflow-hidden mt-1">
                <div key={`bar-${flameAnimKey}`} className="h-full rounded-full animate-flame-bar-3s" />
              </div>

              {flamePhaseDone && (
                <button
                  type="button"
                  onClick={() => setFlameAnimKey((k) => k + 1)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700"
                >
                  <RotateCcw className="w-3 h-3" />
                  Replay 3s flame morph
                </button>
              )}
            </>
          ) : overallEvo ? (
            <EvolutionCharacter
              stage={overallEvo}
              gender={gender}
              size={168}
            />
          ) : (
            <CloudBallMascot
              variant={formMeta ? formMeta.variant : 'cheer'}
              saiyanForm={activeForm}
              size={isSSJ ? 160 : 142}
              showMotionLines={false}
            />
          )}
        </div>

        {/* Headline */}
        <h2
          className={`font-serif leading-[1.08] tracking-[-0.02em] mt-3 whitespace-pre-line ${
            isRedFlame
              ? 'text-[31px] text-[#B91C1C]'
              : isBlue
                ? 'text-[31px] text-cyan-200'
                : isRose
                  ? 'text-[31px] text-pink-200'
                  : isSSJ
                    ? 'text-[33px] text-amber-200'
                    : 'text-[29px] text-[#171717]'
          }`}
        >
          {isRedFlame
            ? 'Red Flame\nUnlocked!'
            : isMaxLegend100
              ? 'Level 100\nMax Legend!'
              : overallEvo && isEvoUnlock
                ? `${overallEvo.label}\nUnlocked!`
                : overallEvo
                  ? `Congratulations!\nLevel ${payload.overallLevel}!`
                  : formMeta
                    ? `${formMeta.label}\nUnlocked!`
                    : `Now for ${payload.level.targetDays} days!`}
        </h2>

        {/* Habit or Evolution Title */}
        <p
          className={`mt-2.5 text-[14px] font-semibold ${
            isSSJ ? 'text-white/90' : 'text-neutral-600'
          }`}
        >
          {overallEvo && evoTitle
            ? isEvoUnlock
              ? `Stage ${overallEvo.stage}: ${evoTitle}`
              : `${evoTitle} • Stage ${overallEvo.stage}`
            : payload.habitTitle}
        </p>

        {/* Details pill */}
        {isRedFlame ? (
          <div className="mt-4 rounded-2xl bg-red-50 border border-red-200/85 px-4 py-3 text-[13px] font-semibold text-red-900 leading-snug">
            Day 9 complete! Your normal flame ignited into the <strong>Red Flame</strong>. You can keep going even further — next stop:{' '}
            <span className="font-extrabold">11d → 21d → 50d → 365d</span>!
          </div>
        ) : isSSJ ? (
          <div className="mt-4 rounded-2xl bg-white/10 border border-white/20 px-4 py-3 text-[13px] font-medium text-white/95">
            {isOverall ? (
              <>
                Reached <span className="font-extrabold">Level {payload.overallLevel ?? 50}</span>!{' '}
                {overallEvo ? overallEvo.reward : 'New aura evolution unlocked!'}
              </>
            ) : (
              <>
                Power level <span className="font-extrabold">{payload.newDays} days</span> complete.
                Your habit bar evolved with a glowing {formMeta?.shortLabel ?? 'new'} aura.
              </>
            )}
          </div>
        ) : isOverall ? (
          <div className="mt-4 rounded-2xl bg-sky-50 border border-sky-200/80 px-4 py-3 text-[13px] font-bold text-[#0F2540]">
            {isEvoUnlock && overallEvo
              ? overallEvo.reward
              : `Awesome discipline — you reached Overall Level ${payload.overallLevel}!`}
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
            isSSJ ? 'text-white/75' : 'text-neutral-500'
          }`}
        >
          {isSSJ
            ? isOverall
              ? 'Keep logging clean days to climb toward Level 100 Legend.'
              : 'Every clean day strengthens your aura and pushes you higher.'
            : isOverall
              ? 'Keep climbing — your character evolves every 10th level up to Lv 100!'
              : payload.level.tagline}
        </p>

        <button
          type="button"
          onClick={onClose}
          className={`mt-6 w-full py-3.5 rounded-full text-[15px] font-bold active:scale-[0.97] transition ${ctaClass}`}
        >
          {isRedFlame ? 'Continue Streak →' : isSSJ ? 'Feel the Aura ⚡' : 'Keep climbing!'}
        </button>
      </div>
    </div>
  );
};
