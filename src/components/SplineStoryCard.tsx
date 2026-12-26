import React, { useId } from 'react';

export interface SplineTheme {
  id: string;
  label: string;
  trayBg: string;
  trayText: string;
  pillBg: string;
  pillText: string;
  lineColor: string;
  glowColor: string;
  darkTop: string;
  darkBottom: string;
}

export const SPLINE_THEMES: SplineTheme[] = [
  {
    id: 'lime',
    label: 'Electric Lime',
    trayBg: '#9DF05C',
    trayText: '#142608',
    pillBg: 'rgba(20, 38, 8, 0.24)',
    pillText: '#F4FDE8',
    lineColor: '#34D058',
    glowColor: 'rgba(52, 208, 88, 0.28)',
    darkTop: '#0E100E',
    darkBottom: '#102112',
  },
  {
    id: 'sunset',
    label: 'Flame',
    trayBg: '#FF8A4C',
    trayText: '#3A1102',
    pillBg: 'rgba(58, 17, 2, 0.24)',
    pillText: '#FFF4ED',
    lineColor: '#FB923C',
    glowColor: 'rgba(251, 146, 60, 0.30)',
    darkTop: '#120D0B',
    darkBottom: '#26140D',
  },
  {
    id: 'sky',
    label: 'Cloud Sky',
    trayBg: '#7DD3FC',
    trayText: '#082F49',
    pillBg: 'rgba(8, 47, 73, 0.22)',
    pillText: '#F0F9FF',
    lineColor: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.28)',
    darkTop: '#0B1015',
    darkBottom: '#0B2030',
  },
  {
    id: 'rose',
    label: 'Rosé',
    trayBg: '#F9A8D4',
    trayText: '#500724',
    pillBg: 'rgba(80, 7, 36, 0.2)',
    pillText: '#FDF2F8',
    lineColor: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.28)',
    darkTop: '#140B10',
    darkBottom: '#2B1020',
  },
  {
    id: 'gold',
    label: 'Ascend Gold',
    trayBg: '#FDE047',
    trayText: '#422006',
    pillBg: 'rgba(66, 32, 6, 0.2)',
    pillText: '#FEFCE8',
    lineColor: '#FACC15',
    glowColor: 'rgba(250, 204, 21, 0.26)',
    darkTop: '#131108',
    darkBottom: '#262009',
  },
];

/** Builds a smooth monotonic-like cubic SVG curve from normalized 0..1 data points. */
export function buildSmoothCurvePath(
  values: number[],
  width: number,
  height: number,
  padY = 14
): { line: string; area: string } {
  const clean = values.filter((v) => Number.isFinite(v));
  const safe = clean.length >= 2 ? clean : [0.15, 0.28, 0.24, 0.48, 0.44, 0.68, 0.85];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(0.01, max - min);
  const pts = safe.map((v, idx) => ({
    x: (idx / (safe.length - 1)) * width,
    y: height - padY - ((v - min) / span) * (height - padY * 2),
  }));

  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    line += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  return { line, area };
}

interface SplineStoryCardProps {
  theme: SplineTheme;
  heroMetric: string;
  caption: string;
  bottomStat: string;
  pillLabel: string;
  curveValues: number[];
  compact?: boolean;
}

/**
 * Tactile dark-on-neon bento milestone card modeled directly after the user's Pic-1 reference:
 * - Glossy dark obsidian upper card with bold metric, glowing spline curve & subtitle
 * - Overlapping vibrant neon lower tray showing bold progress stat + rounded pill
 */
export const SplineStoryCard: React.FC<SplineStoryCardProps> = ({
  theme,
  heroMetric,
  caption,
  bottomStat,
  pillLabel,
  curveValues,
  compact = false,
}) => {
  const rawId = useId();
  const gradId = `spline-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}-${theme.id}`;
  const svgW = compact ? 108 : 260;
  const svgH = compact ? 38 : 88;
  const { line, area } = buildSmoothCurvePath(curveValues, svgW, svgH, compact ? 5 : 10);

  return (
    <div
      className={`w-full ${compact ? 'rounded-[22px]' : 'rounded-[36px]'} overflow-hidden shadow-[0_20px_44px_rgba(0,0,0,0.22)] select-none`}
      style={{ backgroundColor: theme.trayBg }}
    >
      {/* Overlapping dark obsidian top graph card */}
      <div
        className={`relative z-10 w-full ${
          compact ? 'rounded-[20px] px-3 pt-2.5 pb-2.5' : 'rounded-[34px] px-6 pt-6 pb-5'
        } overflow-hidden shadow-[0_12px_28px_rgba(0,0,0,0.28)]`}
        style={{
          background: `radial-gradient(ellipse at 70% 80%, ${theme.glowColor} 0%, transparent 62%), linear-gradient(180deg, ${theme.darkTop} 0%, ${theme.darkBottom} 100%)`,
          border: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <p
          className={`${
            compact ? 'text-[16px]' : 'text-[40px]'
          } font-semibold tracking-[-0.03em] text-white leading-none tabular-nums`}
        >
          {heroMetric}
        </p>

        <div className={compact ? 'my-1.5' : 'my-4'}>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.lineColor} stopOpacity="0.34" />
                <stop offset="100%" stopColor={theme.lineColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradId})`} />
            <path
              d={line}
              fill="none"
              stroke={theme.lineColor}
              strokeWidth={compact ? 2 : 3}
              strokeLinecap="round"
            />
          </svg>
        </div>

        <p
          className={`${
            compact ? 'text-[9.5px]' : 'text-[13.5px]'
          } font-medium text-white/80 truncate`}
        >
          {caption}
        </p>
      </div>

      {/* Vibrant neon lower tray */}
      <div
        className={`flex items-center justify-between gap-2 ${
          compact ? 'px-3 py-2' : 'px-6 pt-4 pb-5'
        }`}
      >
        <span
          className={`${
            compact ? 'text-[14px]' : 'text-[30px]'
          } font-bold tracking-[-0.03em] leading-none tabular-nums`}
          style={{ color: theme.trayText }}
        >
          {bottomStat}
        </span>
        <span
          className={`${
            compact ? 'px-2 py-0.5 text-[8.5px]' : 'px-4 py-1.5 text-[13.5px]'
          } rounded-full font-bold truncate max-w-[55%]`}
          style={{ backgroundColor: theme.pillBg, color: theme.pillText }}
        >
          {pillLabel}
        </span>
      </div>
    </div>
  );
};
