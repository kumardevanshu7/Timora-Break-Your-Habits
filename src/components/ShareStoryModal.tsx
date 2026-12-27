import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Download, ExternalLink, Share2, Trophy, X } from 'lucide-react';
import {
  openSavedGalleryImage,
  saveStoryPng,
  shareStoryPng,
} from '../services/shareStory';
import type { AchievementStatus } from '../config/achievements';
import type { CharacterGender } from '../config/evolution';
import { COMPANY_NAME, LIVE_SITE_URL } from '../config/legal';
import { getLevelInfo } from '../config/levels';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { ShopTitleBadge } from '../config/xpShop';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import type { Habit } from '../types';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import { getCompletedDaysFromElapsed, getHabitElapsedMs } from '../utils/timer';
import { SPLINE_THEMES, SplineStoryCard, type SplineTheme } from './SplineStoryCard';

interface ShareStoryModalProps {
  open: boolean;
  habits: Habit[];
  initialHabitId?: string | null;
  overallStatus: OverallLevelStatus;
  userName: string;
  gender: CharacterGender;
  equippedTitle: ShopTitleBadge;
  featuredBadge: AchievementStatus | null;
  onClose: () => void;
}

function buildGrowthSeries(days: number, seed: number): number[] {
  const base = Math.max(1, days);
  const pts: number[] = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const wave = Math.sin(i * 1.15 + seed) * 0.06 + Math.cos(i * 2.1 + seed) * 0.03;
    pts.push(Math.max(0.06, Math.min(1, t * 0.86 + 0.08 + wave * (1 - t * 0.35) + (base > 20 ? 0.04 : 0))));
  }
  return pts;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number
): string {
  const text = rawText ?? '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

async function waitForFontsSafe(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
    ]);
  } catch {
    // proceed with fallback font
  }
}

async function renderStoryPngBlob(params: {
  theme: SplineTheme;
  heroMetric: string;
  caption: string;
  bottomStat: string;
  pillLabel: string;
  curveValues: number[];
  userName: string;
  titleBadge: string;
  featuredBadgeTitle: string | null;
  levelLabel: string;
}): Promise<Blob | null> {
  await waitForFontsSafe();
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

  // Soft studio backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F6F7F4');
  bg.addColorStop(1, '#E8ECE6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top brand header
  ctx.fillStyle = '#171717';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Timora', W / 2, 230);
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Break Your Habits • Milestone Story', W / 2, 282);

  // Main Pic-1 Spline Card container (tray)
  const cx = 108;
  const cy = 470;
  const cw = W - cx * 2; // 864
  const ch = 840;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.20)';
  ctx.shadowBlur = 70;
  ctx.shadowOffsetY = 30;
  drawRoundedRect(ctx, cx, cy, cw, ch, 84);
  ctx.fillStyle = params.theme.trayBg;
  ctx.fill();
  ctx.restore();

  // Dark overlapping upper graph card
  const dh = 650;
  ctx.save();
  drawRoundedRect(ctx, cx, cy, cw, dh, 82);
  ctx.clip();
  const darkGrad = ctx.createLinearGradient(0, cy, 0, cy + dh);
  darkGrad.addColorStop(0, params.theme.darkTop);
  darkGrad.addColorStop(1, params.theme.darkBottom);
  ctx.fillStyle = darkGrad;
  ctx.fillRect(cx, cy, cw, dh);

  // Glow radial
  const glow = ctx.createRadialGradient(cx + cw * 0.68, cy + dh * 0.78, 20, cx + cw * 0.68, cy + dh * 0.78, 420);
  glow.addColorStop(0, params.theme.glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx, cy, cw, dh);

  // Big hero metric
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '600 104px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitCanvasText(ctx, params.heroMetric, cw - 136), cx + 68, cy + 160, cw - 136);

  // Smooth spline curve
  const gx = cx + 62;
  const gy = cy + 250;
  const gw = cw - 124;
  const gh = 220;
  const vals = params.curveValues;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(0.01, max - min);
  const pts = vals.map((v, i) => ({
    x: gx + (i / (vals.length - 1)) * gw,
    y: gy + gh - ((v - min) / span) * (gh - 30) - 15,
  }));

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    ctx.bezierCurveTo(mx, pts[i].y, mx, pts[i + 1].y, pts[i + 1].x, pts[i + 1].y);
  }
  const areaGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
  areaGrad.addColorStop(0, params.theme.glowColor);
  areaGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.lineTo(gx + gw, gy + gh);
  ctx.lineTo(gx, gy + gh);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    ctx.bezierCurveTo(mx, pts[i].y, mx, pts[i + 1].y, pts[i + 1].x, pts[i + 1].y);
  }
  ctx.strokeStyle = params.theme.lineColor;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Caption inside dark card
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitCanvasText(ctx, params.caption, cw - 136), cx + 68, cy + dh - 64, cw - 136);
  ctx.restore();

  // Bottom lime tray stat + pill
  ctx.fillStyle = params.theme.trayText;
  ctx.textAlign = 'left';
  ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitCanvasText(ctx, params.bottomStat, cw - 490), cx + 68, cy + dh + 122, cw - 490);

  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  const pw = Math.min(340, ctx.measureText(params.pillLabel).width + 78);
  const ph = 74;
  const px = cx + cw - 68 - pw;
  const py = cy + dh + 58;
  drawRoundedRect(ctx, px, py, pw, ph, 37);
  ctx.fillStyle = params.theme.pillBg;
  ctx.fill();
  ctx.fillStyle = params.theme.pillText;
  ctx.textAlign = 'center';
  ctx.fillText(fitCanvasText(ctx, params.pillLabel, pw - 40), px + pw / 2, py + 49, pw - 40);

  // User profile & badges footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#171717';
  ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
  const profileLine = `${params.userName} • ${params.levelLabel}`;
  ctx.fillText(fitCanvasText(ctx, profileLine, W - 120), W / 2, 1455, W - 120);

  const badgeLine = params.featuredBadgeTitle
    ? `${params.titleBadge}  •  🏆 ${params.featuredBadgeTitle}`
    : params.titleBadge;
  ctx.fillStyle = '#525252';
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitCanvasText(ctx, badgeLine, W - 120), W / 2, 1515, W - 120);

  const cleanHost = LIVE_SITE_URL.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Crafted by ${COMPANY_NAME}  •  ${cleanHost}`, W / 2, 1780, W - 120);

  return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export const ShareStoryModal: React.FC<ShareStoryModalProps> = ({
  open,
  habits,
  initialHabitId = null,
  overallStatus,
  userName,
  equippedTitle,
  featuredBadge,
  onClose,
}) => {
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const mountedRef = useRef(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedId, setSelectedId] = useState<string>(initialHabitId ?? 'overall');
  const [themeId, setThemeId] = useState<string>('lime');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgTone, setMsgTone] = useState<'success' | 'error'>('success');
  const [savedUri, setSavedUri] = useState<string | null>(null);

  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (open) {
      setSelectedId(initialHabitId ?? 'overall');
      setNowMs(Date.now());
      setMsg(null);
      setMsgTone('success');
      setSavedUri(null);
      const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
      return () => window.clearInterval(id);
    }
  }, [open, initialHabitId]);

  if (!open) return null;

  const theme = SPLINE_THEMES.find((t) => t.id === themeId) ?? SPLINE_THEMES[0];
  const chosenHabit = activeHabits.find((h) => h.id === selectedId) ?? null;
  const chosenLiveDays = chosenHabit
    ? getCompletedDaysFromElapsed(getHabitElapsedMs(chosenHabit, nowMs))
    : 0;

  const heroMetric = chosenHabit
    ? `${chosenLiveDays} ${chosenLiveDays === 1 ? 'Day' : 'Days'}`
    : `${overallStatus.totalXp.toLocaleString()} XP`;
  const caption = chosenHabit
    ? `${chosenHabit.title} • Live Streak`
    : `Lv ${overallStatus.level}/100 • ${overallStatus.totalCleanDays} Clean Days`;
  const bottomStat = chosenHabit
    ? `${Math.min(100, Math.round(getLevelInfo(chosenLiveDays).barRatio * 100))}%`
    : `Lv ${overallStatus.level}`;
  const pillLabel = chosenHabit
    ? getLevelInfo(chosenLiveDays).shortLabel
    : equippedTitle.name;
  const curveValues = chosenHabit
    ? buildGrowthSeries(chosenLiveDays, chosenHabit.title.length)
    : buildGrowthSeries(overallStatus.totalCleanDays + overallStatus.level, overallStatus.level);

  const exportCard = async (mode: 'download' | 'share') => {
    if (saving) return;
    setSaving(true);
    setMsg(null);
    setMsgTone('success');
    if (mode === 'download') setSavedUri(null);
    try {
      const blob = await renderStoryPngBlob({
        theme,
        heroMetric,
        caption,
        bottomStat,
        pillLabel,
        curveValues,
        userName: userName || 'Friend',
        titleBadge: equippedTitle.name,
        featuredBadgeTitle: featuredBadge?.title ?? null,
        levelLabel: `Lv ${overallStatus.level}/100`,
      });
      if (!blob) throw new Error('Canvas unavailable');

      const fileName = `timora-story-${Date.now()}.png`;
      if (mode === 'share') {
        const res = await shareStoryPng(blob, fileName, `${caption} — ${heroMetric} on Timora!`);
        if (!mountedRef.current) return;
        if (res.shared) hapticSuccess();
        setMsgTone(res.shared ? 'success' : 'error');
        setMsg(res.message);
      } else {
        const res = await saveStoryPng(blob, fileName);
        if (!mountedRef.current) return;
        if (res.saved) {
          hapticSuccess();
          setSavedUri(res.uri ?? null);
        }
        setMsgTone(res.saved ? 'success' : 'error');
        setMsg(res.message);
      }
    } catch {
      if (!mountedRef.current) return;
      setMsgTone('error');
      setMsg('Could not export right now — try again.');
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/55 backdrop-blur-sm flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Share Milestone Story Card"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[92vh] bg-[#F2F3F0] rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <div
          className="shrink-0 touch-none cursor-grab active:cursor-grabbing border-b border-black/5"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>
          <div className="px-5 pt-1.5 pb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700">
                Share Story • 9:16 Card
              </p>
              <h2 className="font-serif text-[24px] leading-tight text-[#171717]">
                Milestone Card
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share card"
              className="-mr-1.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
            >
              <span className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-4 space-y-4 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >
          {/* Pic-1 Spline Milestone Bento Card Preview */}
          <div className="space-y-3">
            <SplineStoryCard
              theme={theme}
              heroMetric={heroMetric}
              caption={caption}
              bottomStat={bottomStat}
              pillLabel={pillLabel}
              curveValues={curveValues}
            />

            {/* Profile Badges preview beneath card */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border"
                style={{
                  backgroundColor: equippedTitle.badgeBg,
                  color: equippedTitle.badgeText,
                  borderColor: equippedTitle.borderColor,
                }}
              >
                <Award className="w-3 h-3" />
                {equippedTitle.name}
              </span>
              {featuredBadge && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: featuredBadge.accent }}
                >
                  <Trophy className="w-3 h-3" />
                  {featuredBadge.title}
                </span>
              )}
            </div>
          </div>

          {/* Theme Color Picker */}
          <div className="space-y-1.5">
            <p className="text-[11.5px] font-bold text-neutral-600">Card Accent</p>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {SPLINE_THEMES.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setThemeId(t.id);
                    }}
                    className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-bold border transition active:scale-95 ${
                      active
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : 'bg-white text-neutral-700 border-neutral-200'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: t.trayBg }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Picker (Overall vs Habit) */}
          {activeHabits.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11.5px] font-bold text-neutral-600">Show Progress For</p>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setSelectedId('overall');
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition ${
                    selectedId === 'overall'
                      ? 'bg-[#171717] text-white'
                      : 'bg-white text-neutral-600 border border-neutral-200'
                  }`}
                >
                  Overall Journey
                </button>
                {activeHabits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setSelectedId(h.id);
                    }}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition ${
                      selectedId === h.id
                        ? 'bg-[#171717] text-white'
                        : 'bg-white text-neutral-600 border border-neutral-200'
                    }`}
                  >
                    {h.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {msg && (
            <div className="flex flex-col items-center gap-2 animate-fade-pop">
              <p
                className={`text-center text-[12px] font-bold leading-snug ${
                  msgTone === 'error' ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {msg}
              </p>
              {savedUri && (
                <button
                  type="button"
                  onClick={() => {
                    void openSavedGalleryImage(savedUri).catch(() => {
                      if (!mountedRef.current) return;
                      setMsgTone('error');
                      setMsg('Could not open Gallery right now. Find it in Pictures/Timora.');
                    });
                  }}
                  className="h-9 px-3.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11.5px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in Gallery
                </button>
              )}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void exportCard('download')}
              className="flex-1 h-12 rounded-full bg-white border border-neutral-200 text-[#171717] text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              Save PNG
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void exportCard('share')}
              className="flex-1 h-12 rounded-full bg-[#171717] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition disabled:opacity-60"
            >
              <Share2 className="w-4 h-4" />
              {saving ? 'Preparing…' : 'Share Story'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
