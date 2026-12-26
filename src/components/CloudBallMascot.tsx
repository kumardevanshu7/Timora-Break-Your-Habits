import React, { useEffect, useState } from 'react';
import {
  MASCOT_ASSET_FILES,
  SAIYAN_FORM_META,
  variantToSaiyanForm,
} from '../config/mascotAssets';
import type { MascotVariant, SaiyanForm } from '../types';

interface CloudBallMascotProps {
  variant: MascotVariant;
  size?: number;
  className?: string;
  /** Kept for API compatibility */
  showMotionLines?: boolean;
  /** Disable animation when parent controls motion directly */
  staticPose?: boolean;
  /** Force golden Super Saiyan 1 when true */
  superSaiyan?: boolean;
  /** Optional explicit Saiyan transformation override */
  saiyanForm?: SaiyanForm;
  /** Subtle radiant cyan glow for Overall Levels 5-9 */
  radiantBlue?: boolean;
}

function getPoseAnimClass(variant: MascotVariant, form: SaiyanForm): string {
  if (form === 'ssj3') return 'animate-ssj3-hover';
  if (form === 'ssj2') return 'animate-ssj2-charge';
  if (form !== 'none') return 'animate-saiyan-float';

  switch (variant) {
    case 'hanging':
      return '';
    case 'sleepy':
      return 'animate-sleepy-breathe';
    case 'zen':
      return 'animate-zen-levitate';
    case 'cheer':
      return 'animate-cheer-hop';
    case 'reminder':
      return 'animate-bell-jingle';
    case 'archiveEmpty':
      return 'animate-bucket-shake';
    case 'delete':
      return 'animate-shy-sway';
    case 'allDone':
      return 'animate-chill-sway';
    case 'empty':
      return 'animate-curious-peek';
    case 'focused':
      return 'animate-focused-ready';
    case 'comfort':
      return 'animate-comfort-sway';
    case 'rateUs':
      return 'animate-star-hug';
    case 'proud':
      return 'animate-proud-bob';
    default:
      return 'animate-cloud-float';
  }
}

/**
 * Timora's live animated Mascot Renderer powered by all 19 real
 * true-alpha transparent PNGs in `public/mascot/`, paired with
 * bespoke physics motions AND live code-rendered Saiyan auras,
 * floating energy motes, and crackling lightning arcs!
 */
export const CloudBallMascot: React.FC<CloudBallMascotProps> = ({
  variant,
  size = 112,
  className = '',
  staticPose = false,
  superSaiyan = false,
  saiyanForm,
  radiantBlue = false,
}) => {
  const effectiveForm: SaiyanForm =
    saiyanForm && saiyanForm !== 'none'
      ? saiyanForm
      : superSaiyan
        ? 'ssj1'
        : variantToSaiyanForm(variant);

  const meta = effectiveForm !== 'none' ? SAIYAN_FORM_META[effectiveForm] : null;
  const resolvedSrc =
    (meta ? MASCOT_ASSET_FILES[meta.variant] : MASCOT_ASSET_FILES[variant]) ||
    MASCOT_ASSET_FILES.happy;
  const [imgSrc, setImgSrc] = useState(resolvedSrc);

  useEffect(() => {
    setImgSrc(resolvedSrc);
  }, [resolvedSrc]);

  const animClass = staticPose ? '' : getPoseAnimClass(variant, effectiveForm);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle radiant cyan glow for Overall Levels 5-9 */}
      {radiantBlue && !meta && (
        <div
          className="absolute inset-[-10%] rounded-full animate-aura-breathe pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(125,211,252,0.52) 0%, rgba(56,189,248,0.18) 52%, transparent 74%)',
          }}
        />
      )}

      {/* LIVE animated Saiyan Aura layers behind crisp aura-free PNG! */}
      {meta && (
        <>
          {/* Outer smooth billowing energy halo */}
          <div
            className="absolute inset-[-20%] rounded-full animate-aura-billow pointer-events-none"
            style={{
              background: `radial-gradient(ellipse 68% 76% at 50% 56%, ${meta.auraInner} 0%, ${meta.auraOuter} 44%, rgba(0,0,0,0) 72%)`,
              filter: size >= 90 ? 'blur(4px)' : 'blur(2px)',
            }}
          />

          {/* Sculpted rising flame silhouette aura (SVG) */}
          <svg
            viewBox="0 0 160 160"
            className="absolute inset-[-18%] w-[136%] h-[136%] pointer-events-none animate-saiyan-aura overflow-visible"
            aria-hidden="true"
          >
            <path
              d={
                effectiveForm === 'ssj3'
                  ? 'M80 4 C95 28, 128 18, 124 52 C148 64, 152 108, 134 134 C118 152, 42 152, 26 134 C8 108, 12 64, 36 52 C32 18, 65 28, 80 4 Z'
                  : 'M80 8 C96 34, 126 32, 126 66 C140 88, 132 128, 108 142 C90 150, 70 150, 52 142 C28 128, 20 88, 34 66 C34 32, 64 34, 80 8 Z'
              }
              fill={meta.auraOuter}
              fillOpacity={effectiveForm === 'ssj3' ? '0.42' : '0.32'}
            />
            <path
              d="M80 20 C94 42, 114 48, 116 78 C124 102, 112 132, 80 138 C48 132, 36 102, 44 78 C46 48, 66 42, 80 20 Z"
              fill={meta.auraInner}
              fillOpacity="0.30"
            />
          </svg>

          {/* Drifting light motes for Blue & Rosé forms */}
          {(effectiveForm === 'blue' || effectiveForm === 'rose') && (
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-[-14%] w-[128%] h-[128%] pointer-events-none overflow-visible"
              aria-hidden="true"
            >
              <circle cx="22" cy="76" r="2.8" fill={meta.sparkColor} className="animate-mote-rise" />
              <circle cx="98" cy="64" r="2.4" fill="#FFFFFF" className="animate-mote-rise" style={{ animationDelay: '0.6s' }} />
              <circle cx="34" cy="30" r="2.2" fill={meta.sparkColor} className="animate-mote-rise" style={{ animationDelay: '1.1s' }} />
              <circle cx="88" cy="90" r="2.6" fill={meta.sparkColor} className="animate-mote-rise" style={{ animationDelay: '1.6s' }} />
            </svg>
          )}

          {/* Extra live crackling lightning sparks for SSJ2 & SSJ3 */}
          {(effectiveForm === 'ssj2' || effectiveForm === 'ssj3') && (
            <svg
              viewBox="0 0 160 160"
              className="absolute inset-[-14%] w-[128%] h-[128%] pointer-events-none animate-saiyan-spark overflow-visible z-20"
              aria-hidden="true"
            >
              <path
                d="M16 42 L28 58 L20 62 L32 82"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M16 42 L28 58 L20 62 L32 82"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M144 36 L132 54 L140 58 L128 78"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M144 36 L132 54 L140 58 L128 78"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          )}
        </>
      )}

      {/* Actual high-DPI transparent artwork */}
      <img
        src={imgSrc}
        alt={`Timora ${meta ? meta.label : variant} mascot`}
        onError={() => {
          if (imgSrc !== MASCOT_ASSET_FILES.happy) {
            setImgSrc(MASCOT_ASSET_FILES.happy);
          }
        }}
        className="w-full h-full object-contain relative z-10 pointer-events-none"
        style={{
          filter: meta
            ? `drop-shadow(0 0 ${size >= 90 ? 12 : 6}px ${meta.auraOuter})`
            : 'drop-shadow(0 6px 12px rgba(15, 37, 64, 0.12))',
        }}
        draggable={false}
      />
    </div>
  );
};
