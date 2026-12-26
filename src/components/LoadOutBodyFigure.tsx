import React, { useId } from 'react';
import type { CharacterGender } from '../config/evolution';
import {
  computeLoadOutPhase,
  getLoadOutPreset,
} from '../config/loadOut';
import { HabitVectorGlyphNodes } from '../config/tablerIcons';

interface LoadOutBodyFigureProps {
  presetId: string;
  gender: CharacterGender;
  days: number;
  /** Incrementing triggers the bad-habit icon drop-in & liquid fill-to-head animation */
  dropAnimNonce?: number;
  /** Compact (card grid) or hero (detail modal / add preview) */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Unified single-contour full-body silhouettes (viewBox 0 0 120 220).
 * Top of head ≈ y:12, bottom of feet ≈ y:208 (fillable height = 196).
 */
const BODY_TOP_Y = 12;
const BODY_BOTTOM_Y = 208;
const BODY_HEIGHT = BODY_BOTTOM_Y - BODY_TOP_Y; // 196

const BOY_BODY_PATH = [
  // Head (cx=60, cy=28, r=15)
  'M 60 12',
  'C 69 12 75 19 75 28',
  'C 75 36 70 42 65 44',
  // Right neck -> broader shoulder -> relaxed arm
  'L 65 50',
  'C 74 51 86 55 89 62',
  'C 93 74 96 95 97 110',
  'C 97.5 117 95 123 90.5 123.5',
  'C 86.5 124 85 118 84 111',
  'C 83 98 81 84 79 75',
  'L 78 75',
  // Right torso -> hip -> straight leg -> foot
  'L 77 114',
  'C 79 135 80 162 82 189',
  'L 84 198',
  'C 85.5 202 89 205 86 207.5',
  'C 82.5 209.5 73 209 70.5 207',
  'C 68.5 205 69.5 200 69 194',
  'C 67 170 65 144 62.5 124',
  'C 61.8 121 58.2 121 57.5 124',
  // Left leg -> foot
  'C 55 144 53 170 51 194',
  'C 50.5 200 51.5 205 49.5 207',
  'C 47 209 37.5 209.5 34 207.5',
  'C 31 205 34.5 202 36 198',
  'L 38 189',
  'C 40 162 41 135 43 114',
  'L 42 75',
  'L 41 75',
  // Left arm -> shoulder -> neck -> back to head
  'C 39 84 37 98 36 111',
  'C 35 118 33.5 124 29.5 123.5',
  'C 25 123 22.5 117 23 110',
  'C 24 95 27 74 31 62',
  'C 34 55 46 51 55 50',
  'L 55 44',
  'C 50 42 45 36 45 28',
  'C 45 19 51 12 60 12 Z',
].join(' ');

// Short styled hair cap for boy silhouette
const BOY_HAIR_PATH =
  'M 44.8 26.2 C 44 15.8 51.2 9.8 60.5 10.2 C 70 10.6 76.2 16.8 75.2 26.6 C 72.5 21.8 67.8 18.6 62 18.2 C 56 17.8 48.8 21 44.8 26.2 Z';

const GIRL_BODY_PATH = [
  // Oval head (cx=60, cy=28, rx=13.5, ry=15.5)
  'M 60 12',
  'C 68 12 73.5 18.5 73.5 27.5',
  'C 73.5 35.5 69.2 42 64.5 43.8',
  // Slender neck -> soft shoulders -> relaxed arm
  'L 64.5 50.5',
  'C 72.5 51.8 82.5 55.2 85.8 61.5',
  'C 89.8 71.5 92.2 92 93.2 108',
  'C 93.8 115.5 91.2 121.5 87.2 121.5',
  'C 83.8 121.5 82.5 116 81.8 109',
  'C 80.5 95 79.2 82 77.2 74',
  'L 76.2 74',
  // Fitted waist -> gentle hip flare -> tapered legs -> feet (echoes user's sketch)
  'C 75 84 74.5 93 75.5 101',
  'C 77.5 109 80 118 79.2 130',
  'C 78.2 146 77.5 167 79.5 190',
  'L 81.5 198.5',
  'C 83 202.5 86 205.5 83.2 207.8',
  'C 80 209.6 71.5 209 69.5 206.8',
  'C 67.8 204.8 69 199.5 68.5 193.5',
  'C 66.8 172 64.8 145 62.2 127',
  'C 61.5 123.5 58.5 123.5 57.8 127',
  'C 55.2 145 53.2 172 51.5 193.5',
  'C 51 199.5 52.2 204.8 50.5 206.8',
  'C 48.5 209 40 209.6 36.8 207.8',
  'C 34 205.5 37 202.5 38.5 198.5',
  'L 40.5 190',
  'C 42.5 167 41.8 146 40.8 130',
  'C 40 118 42.5 109 44.5 101',
  'C 45.5 93 45 84 43.8 74',
  'L 42.8 74',
  'C 40.8 82 39.5 95 38.2 109',
  'C 37.5 116 36.2 121.5 32.8 121.5',
  'C 28.8 121.5 26.2 115.5 26.8 108',
  'C 27.8 92 30.2 71.5 34.2 61.5',
  'C 37.5 55.2 47.5 51.8 55.5 50.5',
  'L 55.5 43.8',
  'C 50.8 42 46.5 35.5 46.5 27.5',
  'C 46.5 18.5 52 12 60 12 Z',
].join(' ');

// Soft side-swept shoulder hair silhouette matching user's reference sketch
const GIRL_HAIR_PATH = [
  'M 60 9.5',
  'C 71.2 9.5 79.4 17.5 79 31',
  'C 78.6 40.5 76.4 47.2 71.5 50.2',
  'C 72.5 42.5 73.2 34.5 72.8 27',
  'C 72.4 20.5 68.5 16.8 63.2 16.2',
  'C 57.5 15.6 50.5 21.5 47.4 30.2',
  'C 47.2 37.2 47.6 43.2 48.5 49.5',
  'C 43.4 46.8 41 39.2 40.8 30',
  'C 40.6 17.2 48.8 9.5 60 9.5 Z',
].join(' ');

// Staggered coordinates packed cleanly inside the torso/head/arms/legs contour
const BAD_ICON_SLOTS: Array<{ x: number; y: number; s: number; rot: number; delayMs: number }> = [
  { x: 60, y: 196, s: 12, rot: -10, delayMs: 0 },
  { x: 45, y: 190, s: 13, rot: 14, delayMs: 45 },
  { x: 75, y: 190, s: 13, rot: -16, delayMs: 80 },
  { x: 47, y: 170, s: 13, rot: -8, delayMs: 120 },
  { x: 73, y: 170, s: 13, rot: 12, delayMs: 155 },
  { x: 49, y: 150, s: 13, rot: 15, delayMs: 195 },
  { x: 71, y: 150, s: 13, rot: -12, delayMs: 230 },
  { x: 52, y: 130, s: 14, rot: -14, delayMs: 265 },
  { x: 69, y: 130, s: 14, rot: 10, delayMs: 300 },
  { x: 48, y: 110, s: 14, rot: 8, delayMs: 340 },
  { x: 60, y: 104, s: 15, rot: -11, delayMs: 375 },
  { x: 73, y: 110, s: 14, rot: 18, delayMs: 405 },
  { x: 44, y: 88, s: 14, rot: -15, delayMs: 440 },
  { x: 60, y: 83, s: 15, rot: 12, delayMs: 470 },
  { x: 76, y: 88, s: 14, rot: -9, delayMs: 505 },
  { x: 45, y: 66, s: 14, rot: 16, delayMs: 535 },
  { x: 60, y: 63, s: 15, rot: -12, delayMs: 570 },
  { x: 75, y: 66, s: 14, rot: 9, delayMs: 600 },
  { x: 60, y: 45, s: 13, rot: -6, delayMs: 635 },
  { x: 54, y: 29, s: 12, rot: 14, delayMs: 670 },
  { x: 66, y: 29, s: 12, rot: -15, delayMs: 705 },
];

const WATER_BUBBLES: Array<{ cx: number; cy: number; r: number; delay: string }> = [
  { cx: 47, cy: 176, r: 2.3, delay: '0s' },
  { cx: 73, cy: 162, r: 2.0, delay: '0.8s' },
  { cx: 56, cy: 132, r: 2.6, delay: '1.4s' },
  { cx: 68, cy: 112, r: 1.9, delay: '2.1s' },
  { cx: 50, cy: 96, r: 2.2, delay: '0.5s' },
  { cx: 62, cy: 76, r: 2.0, delay: '1.7s' },
];

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[104px] h-[188px]',
  md: 'w-[126px] h-[228px]',
  lg: 'w-[152px] h-[274px]',
};

export const LoadOutBodyFigure: React.FC<LoadOutBodyFigureProps> = ({
  presetId,
  gender,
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

  const bodyPath = gender === 'girl' ? GIRL_BODY_PATH : BOY_BODY_PATH;
  const hairPath = gender === 'girl' ? GIRL_HAIR_PATH : BOY_HAIR_PATH;

  const isDrain = info.phase === 'drain';
  const isWater = info.phase === 'water' || info.phase === 'pure';
  const activeFillPct = isDrain ? info.badFillPct : isWater ? info.waterFillPct : 0;
  const fillTopY = BODY_BOTTOM_Y - (BODY_HEIGHT * activeFillPct) / 100;
  const shouldPlayDrop = isDrain && dropAnimNonce > 0;

  return (
    <div
      className={`relative flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label={`${preset.label} ${gender} body: ${info.statusTitle}`}
    >
      {/* Pure Body soft outer glow at Day 42+ */}
      {info.phase === 'pure' && (
        <div
          aria-hidden="true"
          className="absolute inset-x-3 inset-y-4 rounded-full bg-sky-300/35 blur-xl pointer-events-none animate-loadout-pure-glow"
        />
      )}

      {/* Subtle empty cleared sparkles at Day 21 */}
      {info.phase === 'cleared' && (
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

      {info.phase === 'pure' && (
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
            <path d={bodyPath} />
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

        {/* Soft ground shadow under feet */}
        <ellipse cx="60" cy="211" rx="28" ry="3.2" fill="#3B4D61" fillOpacity="0.1" />

        {/* Empty crisp interior */}
        <path
          d={bodyPath}
          fill={info.phase === 'cleared' ? '#F8FFFC' : '#FFFFFF'}
        />

        {/* Clipped interior fill layer */}
        <g clipPath={`url(#${bodyClipId})`}>
          {isDrain && (
            <g key={`drain-${presetId}-${dropAnimNonce}`}>
              {/* GPU-synced liquid level + surface wave rise/drain together */}
              <g
                style={{
                  transform: `translateY(${fillTopY}px)`,
                  transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }}
              >
                <g className={shouldPlayDrop ? 'animate-loadout-liquid-rise' : ''}>
                  <rect
                    x="0"
                    y="0"
                    width="120"
                    height={BODY_HEIGHT + 24}
                    fill={`url(#${badGradId})`}
                  />

                  {/* Subtle top liquid surface meniscus moves in lockstep */}
                  {info.badFillPct < 100 && (
                    <path
                      d="M -120 0 Q -90 -3.2 -60 0 T 0 0 T 60 0 T 120 0 T 180 0 T 240 0 L 240 12 L -120 12 Z"
                      fill="rgba(255,255,255,0.24)"
                      className="animate-loadout-wave-slow"
                    />
                  )}
                </g>
              </g>

              {/* Packed bad-habit icons raining into the body & fading smoothly as liquid drains past them */}
              {BAD_ICON_SLOTS.map((slot, idx) => {
                const scale = slot.s / 24;
                const submerged = slot.y >= fillTopY - 2;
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
                        fill="none"
                        stroke={preset.iconTint}
                        strokeOpacity="0.82"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <HabitVectorGlyphNodes id={preset.icon} />
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {isWater && (
            <g>
              {/* GPU-synced water body + dual waves + caustic streak glide smoothly together (zero wave gap!) */}
              <g
                style={{
                  transform: `translateY(${fillTopY}px)`,
                  transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }}
              >
                <rect
                  x="0"
                  y="0"
                  width="120"
                  height={BODY_HEIGHT + 24}
                  fill={`url(#${waterGradId})`}
                />

                {/* Dual wave meniscus crest locked right on top of the blue water surface */}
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

                {/* Light caustic highlight streak */}
                <rect
                  x="45"
                  y="8"
                  width="6"
                  height={BODY_HEIGHT}
                  rx="3"
                  fill="#FFFFFF"
                  fillOpacity="0.16"
                />
              </g>

              {/* Rising micro-bubbles anchored in body coords & fading in smoothly as water reaches them */}
              {WATER_BUBBLES.map((b, idx) => {
                const visible = b.cy > fillTopY + 10;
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
          )}
        </g>

        {/* Crisp outer body stroke (matches user's reference drawing style) */}
        <path
          d={bodyPath}
          fill="none"
          stroke={info.phase === 'cleared' ? '#10B981' : '#3B4D61'}
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hair overlay accent (keeps hair crisp & slate-blue regardless of liquid inside) */}
        <path d={hairPath} fill="#4E6278" fillOpacity="1" />

        {/* Subtle minimalist face hint? Keep clean faceless silhouette matching the user's sketch! */}
      </svg>
    </div>
  );
};
