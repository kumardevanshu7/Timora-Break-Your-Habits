import React, { useEffect, useState } from 'react';
import {
  getEvolutionImageSrc,
  hasEvolutionImage,
  type CharacterGender,
  type EvolutionAura,
  type EvolutionStage,
} from '../config/evolution';
import { CloudBallMascot } from './CloudBallMascot';

interface EvolutionCharacterProps {
  stage: EvolutionStage;
  gender: CharacterGender;
  size?: number;
  className?: string;
  staticPose?: boolean;
  /** Shows a clean Pokémon-style dark silhouette for locked roadmap stages */
  lockedSilhouette?: boolean;
  /** Disable aura effects for compact thumbnails */
  compact?: boolean;
}

function getStageAnimClass(stageNumber: number, aura: EvolutionAura): string {
  if (aura === 'ssj3') return 'animate-ssj3-hover';
  if (aura === 'ssj2') return 'animate-ssj2-charge';
  if (aura === 'ssj1' || aura === 'blue' || aura === 'rose') return 'animate-saiyan-float';
  if (stageNumber === 1) return 'animate-sleepy-breathe';
  if (stageNumber === 2) return 'animate-cheer-hop';
  if (stageNumber === 3) return 'animate-proud-bob';
  if (stageNumber === 4) return 'animate-focused-ready';
  return 'animate-cloud-float';
}

function getAuraPalette(aura: EvolutionAura): { inner: string; outer: string; spark: string } | null {
  switch (aura) {
    case 'ssj1':
      return { inner: 'rgba(254, 240, 138, 0.88)', outer: 'rgba(251, 191, 36, 0.44)', spark: '#FDE047' };
    case 'ssj2':
      return { inner: 'rgba(254, 240, 138, 0.94)', outer: 'rgba(245, 158, 11, 0.52)', spark: '#38BDF8' };
    case 'ssj3':
      return { inner: 'rgba(253, 224, 71, 0.96)', outer: 'rgba(234, 88, 12, 0.50)', spark: '#FEF08A' };
    case 'blue':
      return { inner: 'rgba(186, 230, 253, 0.92)', outer: 'rgba(6, 182, 212, 0.50)', spark: '#67E8F9' };
    case 'rose':
      return { inner: 'rgba(251, 207, 232, 0.92)', outer: 'rgba(219, 39, 119, 0.48)', spark: '#F472B6' };
    case 'sky':
      return { inner: 'rgba(186, 230, 253, 0.65)', outer: 'rgba(56, 189, 248, 0.25)', spark: '#7DD3FC' };
    default:
      return null;
  }
}

/**
 * Renders the user's real Boy/Girl Level 1-100 Evolution PNG artwork
 * with stage-matched physics motion, live aura effects, crackling lightning,
 * locked Pokédex silhouettes, and graceful fallback for missing art slots.
 */
export const EvolutionCharacter: React.FC<EvolutionCharacterProps> = ({
  stage,
  gender,
  size = 112,
  className = '',
  staticPose = false,
  lockedSilhouette = false,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const canUseImage = hasEvolutionImage(stage, gender) && !imgFailed;
  const imgSrc = getEvolutionImageSrc(stage, gender);

  useEffect(() => {
    setImgFailed(false);
  }, [imgSrc]);
  const palette = !lockedSilhouette && !compact ? getAuraPalette(stage.aura) : null;
  const isStrongAura =
    stage.aura === 'ssj1' ||
    stage.aura === 'ssj2' ||
    stage.aura === 'ssj3' ||
    stage.aura === 'blue' ||
    stage.aura === 'rose';

  const animClass =
    staticPose || lockedSilhouette || compact ? '' : getStageAnimClass(stage.stage, stage.aura);

  if (!canUseImage) {
    return (
      <div
        className={`relative inline-flex items-center justify-center ${
          lockedSilhouette ? 'brightness-0 opacity-20' : ''
        } ${className}`}
        style={{ width: size, height: size }}
      >
        <CloudBallMascot
          variant={stage.fallbackVariant}
          size={size}
          staticPose={staticPose || lockedSilhouette || compact}
          saiyanForm={
            stage.aura === 'ssj1' ||
            stage.aura === 'ssj2' ||
            stage.aura === 'ssj3' ||
            stage.aura === 'blue' ||
            stage.aura === 'rose'
              ? stage.aura
              : 'none'
          }
          radiantBlue={stage.aura === 'sky'}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animClass} ${className}`}
      style={{ width: size, height: size }}
      aria-label={`${gender === 'girl' ? stage.girlTitle : stage.boyTitle} (Stage ${stage.stage})`}
    >
      {/* Live aura layers behind high-DPI transparent evolution artwork */}
      {palette && (
        <>
          <div
            className={`absolute rounded-full pointer-events-none ${
              isStrongAura ? 'inset-[-16%] animate-aura-billow' : 'inset-[-10%] animate-aura-breathe'
            }`}
            style={{
              background: `radial-gradient(ellipse 68% 76% at 50% 56%, ${palette.inner} 0%, ${palette.outer} 44%, rgba(0,0,0,0) 74%)`,
              filter: size >= 90 ? 'blur(5px)' : 'blur(2px)',
            }}
          />

          {(stage.aura === 'blue' || stage.aura === 'rose') && (
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-[-12%] w-[124%] h-[124%] pointer-events-none overflow-visible"
              aria-hidden="true"
            >
              <circle cx="20" cy="74" r="2.6" fill={palette.spark} className="animate-mote-rise" />
              <circle cx="100" cy="60" r="2.2" fill="#FFFFFF" className="animate-mote-rise" style={{ animationDelay: '0.6s' }} />
              <circle cx="32" cy="28" r="2" fill={palette.spark} className="animate-mote-rise" style={{ animationDelay: '1.1s' }} />
              <circle cx="88" cy="88" r="2.4" fill={palette.spark} className="animate-mote-rise" style={{ animationDelay: '1.6s' }} />
            </svg>
          )}

          {(stage.aura === 'ssj2' || stage.aura === 'ssj3') && (
            <svg
              viewBox="0 0 160 160"
              className="absolute inset-[-12%] w-[124%] h-[124%] pointer-events-none animate-saiyan-spark overflow-visible z-20"
              aria-hidden="true"
            >
              <path
                d="M14 40 L26 56 L18 60 L30 80"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M14 40 L26 56 L18 60 L30 80"
                stroke="#38BDF8"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M146 34 L134 52 L142 56 L130 76"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M146 34 L134 52 L142 56 L130 76"
                stroke="#38BDF8"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          )}
        </>
      )}

      <img
        key={imgSrc}
        src={imgSrc}
        alt={`${gender === 'girl' ? stage.girlTitle : stage.boyTitle}`}
        onError={() => setImgFailed(true)}
        className="w-full h-full object-contain relative z-10 pointer-events-none transition-all duration-300"
        style={{
          filter: lockedSilhouette
            ? 'brightness(0) opacity(0.2)'
            : palette && isStrongAura
              ? `drop-shadow(0 0 ${size >= 90 ? 10 : 5}px ${palette.outer})`
              : 'drop-shadow(0 6px 12px rgba(15, 37, 64, 0.14))',
        }}
        draggable={false}
      />
    </div>
  );
};
