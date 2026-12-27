import React, { useId } from 'react';
import type { CharacterGender } from '../config/evolution';
import {
  computeLoadOutPhase,
  getLoadOutPreset,
} from '../config/loadOut';
import {
  CleanBodyGlyphNodes,
  getBodyGeometry,
  hasCleanBodyGlyph,
  type LoadOutBodyTemplateId,
} from '../config/loadOutBodyTemplates';
import { HabitVectorGlyphNodes } from '../config/tablerIcons';

interface LoadOutBodyFigureProps {
  presetId: string;
  gender: CharacterGender;
  /** Choose from 6 Boy/Girl body templates (defaults to 'classic') */
  templateId?: LoadOutBodyTemplateId;
  days: number;
  /** Incrementing triggers the bad-habit icon drop-in & liquid fill-to-head animation */
  dropAnimNonce?: number;
  /** Compact (card grid) or medium/hero (detail modal / add preview) */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-[58px] h-[106px]',
  sm: 'w-[104px] h-[188px]',
  md: 'w-[126px] h-[228px]',
  lg: 'w-[152px] h-[274px]',
};

export const LoadOutBodyFigure: React.FC<LoadOutBodyFigureProps> = ({
  presetId,
  gender,
  templateId = 'classic',
  days,
  dropAnimNonce = 0,
  size = 'sm',
  className = '',
}) => {
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyClipId = `lo-body-${safeUid}`;
  const badGradId = `lo-bad-${safeUid}`;
  const waterGradId = `lo-water-${safeUid}`;

  const preset = getLoadOutPreset(presetId);
  const info = computeLoadOutPhase(days);
  const geom = getBodyGeometry(templateId, gender);

  const bodyHeight = Math.max(1, geom.bottomY - geom.topY);
  const badY = geom.bottomY - (bodyHeight * info.badFillPct) / 100;
  const waterY = geom.bottomY - (bodyHeight * info.waterFillPct) / 100;
  const showBad = info.badFillPct > 0;
  const showWater = info.waterFillPct > 0;
  const shouldPlayDrop = showBad && dropAnimNonce > 0;
  const useCleanGlyph = hasCleanBodyGlyph(preset.icon);

  return (
    <div
      className={`relative flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label={`${preset.label} ${gender} ${templateId} body: ${info.statusTitle}`}
    >
      {/* Pure Body soft outer glow at Day 42+ */}
      {info.phase === 'pure' && (
        <div
          aria-hidden="true"
          className="absolute inset-x-3 inset-y-4 rounded-full bg-sky-300/35 blur-xl pointer-events-none animate-loadout-pure-glow"
        />
      )}

      {/* Subtle empty cleared sparkles at Day 21 */}
      {info.phase === 'cleared' && size !== 'xs' && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-3 left-3 text-emerald-500 text-[13px] animate-loadout-sparkle pointer-events-none"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute top-12 right-2 text-sky-400 text-[11px] animate-loadout-sparkle pointer-events-none"
            style={{ animationDelay: '0.7s' }}
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-14 left-2 text-emerald-400 text-[10px] animate-loadout-sparkle pointer-events-none"
            style={{ animationDelay: '1.2s' }}
          >
            ✦
          </span>
        </>
      )}

      {info.phase === 'pure' && size !== 'xs' && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-2 right-3 text-sky-500 text-[14px] animate-loadout-sparkle pointer-events-none"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute top-14 left-2 text-cyan-400 text-[11px] animate-loadout-sparkle pointer-events-none"
            style={{ animationDelay: '0.9s' }}
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-16 right-2 text-sky-400 text-[12px] animate-loadout-sparkle pointer-events-none"
            style={{ animationDelay: '1.4s' }}
          >
            ✦
          </span>
        </>
      )}

      <svg
        viewBox="0 0 120 220"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={bodyClipId}>
            <path d={geom.bodyPath} />
          </clipPath>

          <linearGradient id={badGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={preset.fillTop} stopOpacity="0.88" />
            <stop offset="100%" stopColor={preset.fillBottom} stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id={waterGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#72C4FF" />
            <stop offset="48%" stopColor="#3194EE" />
            <stop offset="100%" stopColor="#1B6AC9" />
          </linearGradient>
        </defs>

        {/* Soft ground shadow under feet / lotus base */}
        <ellipse
          cx="60"
          cy={geom.shadowCy}
          rx={geom.shadowRx}
          ry="3.2"
          fill="#3B4D61"
          fillOpacity="0.1"
        />

        {/* Empty crisp interior */}
        <path
          d={geom.bodyPath}
          fill={info.phase === 'cleared' ? '#F8FFFC' : '#FFFFFF'}
        />

        {/* Clipped interior fill layers — BOTH stay mounted so Day 21->22 transitions fluidly */}
        <g clipPath={`url(#${bodyClipId})`}>
          {/* BAD HABIT DRAIN LAYER (Day 0–20) */}
          <g
            key={`drain-${presetId}-${templateId}-${dropAnimNonce}`}
            style={{
              opacity: showBad ? 1 : 0,
              transition: showBad ? 'opacity 200ms ease' : 'opacity 200ms ease 400ms',
              pointerEvents: 'none',
            }}
          >
            {/* Spring-synced liquid level + surface wave */}
            <g
              style={{
                transform: `translateY(${badY}px)`,
                transition: 'transform 700ms cubic-bezier(0.34, 1.3, 0.64, 1)',
                willChange: 'transform',
              }}
            >
              <g className={shouldPlayDrop ? 'animate-loadout-liquid-rise' : ''}>
                <rect
                  x="0"
                  y="0"
                  width="120"
                  height={bodyHeight + 24}
                  fill={`url(#${badGradId})`}
                />

                {info.badFillPct < 100 && (
                  <path
                    d="M -120 0 Q -90 -3.2 -60 0 T 0 0 T 60 0 T 120 0 T 180 0 T 240 0 L 240 12 L -120 12 Z"
                    fill="rgba(255,255,255,0.24)"
                    className="animate-loadout-wave-slow"
                  />
                )}
              </g>
            </g>

            {/* Packed clean UN-SLASHED icons raining into the body */}
            {size !== 'xs' &&
              geom.iconSlots.map((slot, idx) => {
                const scale = slot.s / 24;
                const submerged = showBad && slot.y >= badY - 2;
                return (
                  <g
                    key={idx}
                    transform={`translate(${slot.x - slot.s / 2}, ${slot.y - slot.s / 2})`}
                    style={{
                      opacity: submerged ? 1 : 0,
                      transition: 'opacity 280ms ease',
                    }}
                  >
                    <g
                      className={shouldPlayDrop ? 'animate-loadout-drop' : ''}
                      style={
                        shouldPlayDrop
                          ? { animationDelay: `${Math.min(slot.delayMs, 680)}ms` }
                          : undefined
                      }
                    >
                      <g
                        transform={`rotate(${slot.rot} ${slot.s / 2} ${slot.s / 2}) scale(${scale})`}
                        color={preset.iconTint}
                        fill="none"
                        stroke={preset.iconTint}
                        strokeOpacity="0.82"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {useCleanGlyph ? (
                          <CleanBodyGlyphNodes id={preset.icon} />
                        ) : (
                          <HabitVectorGlyphNodes id={preset.icon} />
                        )}
                      </g>
                    </g>
                  </g>
                );
              })}
          </g>

          {/* PURE WATER FILL LAYER (Day 22–42+) */}
          <g
            style={{
              opacity: showWater ? 1 : 0,
              transition: showWater ? 'opacity 200ms ease' : 'opacity 200ms ease 400ms',
              pointerEvents: 'none',
            }}
          >
            {/* Spring-synced water body + dual waves + caustic streak */}
            <g
              style={{
                transform: `translateY(${waterY}px)`,
                transition: 'transform 700ms cubic-bezier(0.34, 1.3, 0.64, 1)',
                willChange: 'transform',
              }}
            >
              <rect
                x="0"
                y="0"
                width="120"
                height={bodyHeight + 24}
                fill={`url(#${waterGradId})`}
              />

              {info.waterFillPct < 100 && (
                <>
                  <path
                    d="M -120 0 Q -90 -4.2 -60 0 T 0 0 T 60 0 T 120 0 T 180 0 T 240 0 L 240 12 L -120 12 Z"
                    fill="#79C8FF"
                    fillOpacity="0.88"
                    className="animate-loadout-wave-slow"
                  />
                  <path
                    d="M 0 1 Q 30 -3.5 60 1 T 120 1 T 180 1 T 240 1 L 240 12 L 0 12 Z"
                    fill="#3496F0"
                    fillOpacity="0.92"
                    className="animate-loadout-wave"
                  />
                </>
              )}

              <rect
                x="45"
                y="8"
                width="6"
                height={bodyHeight}
                rx="3"
                fill="#FFFFFF"
                fillOpacity="0.16"
              />
            </g>

            {size !== 'xs' &&
              geom.bubbles.map((b, idx) => {
                const visible = showWater && b.cy > waterY + 10;
                return (
                  <g
                    key={idx}
                    style={{
                      opacity: visible ? 1 : 0,
                      transition: 'opacity 320ms ease',
                    }}
                  >
                    <circle
                      cx={b.cx}
                      cy={b.cy}
                      r={b.r}
                      fill="#FFFFFF"
                      fillOpacity="0.68"
                      className={visible ? 'animate-loadout-bubble' : ''}
                      style={visible ? { animationDelay: b.delay } : undefined}
                    />
                  </g>
                );
              })}
          </g>
        </g>

        {/* Crisp outer body stroke */}
        <path
          d={geom.bodyPath}
          fill="none"
          stroke={info.phase === 'cleared' ? '#10B981' : '#3B4D61'}
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hair overlay accent (keeps hair crisp & slate-blue regardless of liquid inside) */}
        <path d={geom.hairPath} fill="#4E6278" />
      </svg>
    </div>
  );
};
