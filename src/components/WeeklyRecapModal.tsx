import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Download, Eye, EyeOff, Lock, Share2, Sparkles, X } from 'lucide-react';
import { COMPANY_NAME, LIVE_SITE_URL } from '../config/legal';
import { MASCOT_ASSET_FILES } from '../config/mascotAssets';
import { getProfileGlassTheme, getShopCardById } from '../config/xpShop';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { saveStoryPng, shareStoryPng } from '../services/shareStory';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { WeeklyRecapData } from '../utils/weeklyRecap';
import { CloudBallMascot } from './CloudBallMascot';

interface WeeklyRecapModalProps {
  open: boolean;
  recap: WeeklyRecapData | null;
  equippedCardId: string;
  onClose: () => void;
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

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function waitForFontsSafe(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
    ]);
  } catch {
    // fallback fonts are fine
  }
}

function getSharedBestHabitLabel(recap: WeeklyRecapData, showHabitName: boolean): string {
  if (!recap.bestHabit) return 'None yet';
  if (recap.bestHabit.isPrivate) return 'Private';
  if (!showHabitName) return 'Hidden';
  return recap.bestHabit.title;
}

async function renderWeeklyRecapBlob(params: {
  recap: WeeklyRecapData;
  equippedCardId: string;
  showHabitName: boolean;
}): Promise<Blob | null> {
  const { recap, equippedCardId, showHabitName } = params;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  try {
    await waitForFontsSafe();
    const card = getShopCardById(equippedCardId);
    const glass = getProfileGlassTheme(equippedCardId);

    // Background gradient matching user's equipped XP Shop card theme
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.38, card.plateBg);
    bg.addColorStop(1, glass.avatarBg);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft ambient accent halo behind mascot
    const glow = ctx.createRadialGradient(W / 2, 540, 40, W / 2, 540, 380);
    glow.addColorStop(0, `${glass.accentDot}28`);
    glow.addColorStop(1, `${glass.accentDot}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 120, W, 860);

    // Outer subtle card frame
    drawRoundedRect(ctx, 64, 96, W - 128, H - 192, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.stroke();

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = glass.pillText;
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WEEKLY RECAP', W / 2, 198);

    ctx.fillStyle = '#171717';
    ctx.font = '600 84px "Fraunces", Georgia, serif';
    ctx.fillText('Your Week', W / 2, 294);

    ctx.fillStyle = '#525252';
    ctx.font = '600 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(recap.dateRangeLabel, W / 2, 354);

    // Mascot PNG (cheer for 0 slips, comfort otherwise)
    const mascotSrc = MASCOT_ASSET_FILES[recap.mascotVariant];
    const mascotImg = await loadImageSafe(mascotSrc);
    if (mascotImg) {
      const mSize = 310;
      const ratio = mascotImg.width > 0 ? mascotImg.height / mascotImg.width : 1;
      const drawW = ratio > 1 ? mSize / ratio : mSize;
      const drawH = ratio > 1 ? mSize : mSize * ratio;
      ctx.drawImage(mascotImg, (W - drawW) / 2, 410 + (mSize - drawH) / 2, drawW, drawH);
    }

    // Big clean days metric
    ctx.fillStyle = '#171717';
    ctx.font = '800 184px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(String(recap.cleanDays), W / 2, 912);

    ctx.fillStyle = '#404040';
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    const cleanSubtitle =
      recap.trackedHabitsCount > 1
        ? `clean habit-${recap.cleanDays === 1 ? 'day' : 'days'} • ${recap.trackedHabitsCount} habits`
        : `clean ${recap.cleanDays === 1 ? 'day' : 'days'}`;
    ctx.fillText(cleanSubtitle, W / 2, 968);

    // Seven day dots (M T W T F S S)
    const dotY = 1094;
    const dotSpacing = 114;
    const startX = W / 2 - 3 * dotSpacing;
    recap.perDay.forEach((d, idx) => {
      const cx = startX + idx * dotSpacing;
      ctx.beginPath();
      ctx.arc(cx, dotY, 34, 0, Math.PI * 2);
      ctx.fillStyle =
        d.status === 'clean'
          ? '#10B981'
          : d.status === 'slip'
            ? '#FB923C'
            : '#D4D4D8';
      ctx.fill();

      ctx.fillStyle = d.status === 'none' ? '#525252' : '#FFFFFF';
      ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(d.shortLabel, cx, dotY + 9);
    });

    // 3 small tiles: Best habit, Slips, XP from clean days
    const bestLabel = getSharedBestHabitLabel(recap, showHabitName);
    const tileY = 1200;
    const tileH = 190;
    const gap = 24;
    const tileW = (W - 224 - gap * 2) / 3;
    const tiles = [
      { label: 'BEST HABIT', value: bestLabel, accent: '#171717' },
      { label: 'SLIPS', value: String(recap.slips), accent: recap.slips === 0 ? '#059669' : '#EA580C' },
      { label: 'XP EARNED', value: `+${recap.xpFromDays}`, accent: '#0369A1' },
    ];
    tiles.forEach((tile, i) => {
      const tx = 112 + i * (tileW + gap);
      drawRoundedRect(ctx, tx, tileY, tileW, tileH, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.stroke();

      ctx.fillStyle = '#737373';
      ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(tile.label, tx + tileW / 2, tileY + 62);

      ctx.fillStyle = tile.accent;
      ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fitCanvasText(ctx, tile.value, tileW - 34), tx + tileW / 2, tileY + 126);
    });

    // Warm one-line message
    ctx.fillStyle = '#262626';
    ctx.font = '600 38px "Fraunces", Georgia, serif';
    const msg = recap.message;
    ctx.fillText(fitCanvasText(ctx, msg, W - 200), W / 2, 1524);

    // Subtle footer watermark (zero notes, zero reasons, zero private habits)
    const cleanHost = LIVE_SITE_URL.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    ctx.fillStyle = '#737373';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Timora by ${COMPANY_NAME}  •  ${cleanHost}`, W / 2, 1738);

    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export const WeeklyRecapModal: React.FC<WeeklyRecapModalProps> = ({
  open,
  recap,
  equippedCardId,
  onClose,
}) => {
  const [phaseMs, setPhaseMs] = useState(0);
  const [showHabitName, setShowHabitName] = useState(false);
  const [busyAction, setBusyAction] = useState<'share' | 'save' | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const celebratedRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open || !recap) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setPhaseMs(0);
      setFeedback(null);
      setShowHabitName(false);
      celebratedRef.current = null;
      return;
    }

    // Haptics + light confetti burst once per open
    if (celebratedRef.current !== recap.weekStartISO) {
      celebratedRef.current = recap.weekStartISO;
      if (recap.slips === 0) {
        hapticSuccess();
        if (!reducedMotion) {
          confetti({
            particleCount: 48,
            spread: 68,
            origin: { y: 0.45 },
            ticks: 150,
            scalar: 0.85,
            colors: ['#10B981', '#FDE047', '#38BDF8', '#F97316'],
          });
        }
      } else {
        hapticTap();
      }
    }

    if (reducedMotion) {
      setPhaseMs(1700);
      return;
    }

    startRef.current = performance.now();
    setPhaseMs(0);
    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      if (elapsed >= 1650) {
        setPhaseMs(1700);
        rafRef.current = null;
        return;
      }
      setPhaseMs(elapsed);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open, recap, reducedMotion]);

  if (!open || !recap) return null;

  const glass = getProfileGlassTheme(equippedCardId);
  const card = getShopCardById(equippedCardId);

  const finishAnimNow = () => {
    if (phaseMs >= 1650) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPhaseMs(1700);
  };

  // GPU-only animation curve helpers (transform + opacity only, 0–1600ms total)
  const prog = (start: number, end: number) =>
    Math.max(0, Math.min(1, (phaseMs - start) / Math.max(1, end - start)));
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  const mascotP = easeOutCubic(prog(200, 600));
  const countP = easeOutCubic(prog(400, 1000));
  const displayCleanDays = Math.round(recap.cleanDays * countP);
  const msgAndBtnP = easeOutCubic(prog(1300, 1600));

  const bestIsPrivate = Boolean(recap.bestHabit?.isPrivate);
  const canToggleName = Boolean(recap.bestHabit && !bestIsPrivate);
  const displayedBestHabit = getSharedBestHabitLabel(recap, showHabitName);

  const handleExport = async (mode: 'share' | 'save') => {
    if (busyAction) return;
    hapticTap();
    finishAnimNow();
    setBusyAction(mode);
    setFeedback(null);
    try {
      const blob = await renderWeeklyRecapBlob({
        recap,
        equippedCardId,
        showHabitName: canToggleName && showHabitName,
      });
      if (!blob) {
        if (mountedRef.current) setFeedback({ text: 'Could not generate image.', tone: 'err' });
        return;
      }
      const fileName = `timora-weekly-${recap.weekStartISO}.png`;
      if (mode === 'share') {
        const res = await shareStoryPng(
          blob,
          fileName,
          `My Timora week (${recap.dateRangeLabel}): ${recap.cleanDays} clean habit-${recap.cleanDays === 1 ? 'day' : 'days'}!`
        );
        if (mountedRef.current) {
          setFeedback({ text: res.message, tone: res.shared ? 'ok' : 'err' });
        }
      } else {
        const res = await saveStoryPng(blob, fileName);
        if (mountedRef.current) {
          setFeedback({ text: res.message, tone: res.saved ? 'ok' : 'err' });
        }
      }
    } finally {
      if (mountedRef.current) setBusyAction(null);
    }
  };

  const tiles = [
    { label: 'Best habit', value: displayedBestHabit, accent: 'text-[#171717]' },
    {
      label: 'Slips',
      value: String(recap.slips),
      accent: recap.slips === 0 ? 'text-emerald-700' : 'text-orange-600',
    },
    { label: 'XP earned', value: `+${recap.xpFromDays}`, accent: 'text-sky-700' },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      style={drag.backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Weekly Recap"
    >
      <div
        className="w-full max-w-[460px] h-[100dvh] sm:h-[94vh] sm:rounded-t-[32px] flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
        style={{
          ...drag.sheetStyle,
          background: glass.surfaceBg,
          paddingTop: 'var(--sat)',
          paddingBottom: 'calc(var(--sab) + 14px)',
        }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => {
          e.stopPropagation();
          finishAnimNow();
        }}
      >
        {/* Drag handle + top bar */}
        <div
          className="px-4 pt-2.5 pb-1 flex flex-col items-center shrink-0 touch-none"
          {...drag.handleTouchProps}
        >
          <span className="w-10 h-1.5 rounded-full bg-black/15" />
          <div className="w-full mt-2 flex items-center justify-between gap-2">
            <span
              className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border border-black/5"
              style={{ backgroundColor: glass.pillBg, color: glass.pillText }}
            >
              Weekly Recap
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close weekly recap"
              className="w-9 h-9 rounded-full bg-white/75 border border-black/5 flex items-center justify-center text-neutral-700 active:scale-95 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scroll-safe content (fits 360px cleanly without clipping) */}
        <div
          className="flex-1 overflow-y-auto px-5 pb-3 flex flex-col items-center justify-between gap-3"
          data-lenis-prevent
          {...drag.bodyScrollTouchHandlers}
        >
          {/* 1. Header */}
          <div className="text-center mt-0.5 shrink-0">
            <h2 className="font-serif text-[32px] leading-tight text-[#171717]">
              Your Week
            </h2>
            <p className="text-[12.5px] font-semibold text-neutral-600 mt-0.5">
              {recap.dateRangeLabel}
            </p>
          </div>

          {/* 2. Mascot (200–600ms scale 0.8 -> 1 spring feel) */}
          <div
            className="shrink-0 flex items-center justify-center"
            style={{
              opacity: mascotP,
              transform: `scale(${0.8 + 0.2 * mascotP})`,
              willChange: 'transform, opacity',
            }}
          >
            <CloudBallMascot
              variant={recap.mascotVariant}
              size={118}
              staticPose={reducedMotion}
            />
          </div>

          {/* 3. Big Clean Days Number (400–1000ms count up) */}
          <div className="text-center shrink-0 -mt-1">
            <p className="text-[64px] leading-none font-extrabold text-[#171717] tabular-nums tracking-tight">
              {displayCleanDays}
            </p>
            <p className="text-[12.5px] font-bold text-neutral-600 mt-1">
              {recap.trackedHabitsCount > 1
                ? `clean habit-${recap.cleanDays === 1 ? 'day' : 'days'} • ${recap.trackedHabitsCount} habits`
                : `clean ${recap.cleanDays === 1 ? 'day' : 'days'}`}
            </p>
          </div>

          {/* 4. Seven day dots (700–1200ms, 70ms apart) */}
          <div
            className="w-full flex items-center justify-between gap-1.5 px-1 max-w-[330px] shrink-0"
            aria-label="Daily status Monday to Sunday"
          >
            {recap.perDay.map((day, idx) => {
              const dotP = easeOutCubic(prog(700 + idx * 70, 880 + idx * 70));
              const bgClass =
                day.status === 'clean'
                  ? 'bg-emerald-500 text-white'
                  : day.status === 'slip'
                    ? 'bg-orange-400 text-white'
                    : 'bg-neutral-200/90 text-neutral-600';
              return (
                <div
                  key={day.dateISO}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-extrabold shadow-xs ${bgClass}`}
                  title={`${day.dateISO}: ${day.status}`}
                  style={{
                    opacity: dotP,
                    transform: `scale(${0.65 + 0.35 * dotP})`,
                    willChange: 'transform, opacity',
                  }}
                >
                  {day.shortLabel}
                </div>
              );
            })}
          </div>

          {/* 5. Three small tiles (1000–1400ms, 80ms apart) */}
          <div className="w-full grid grid-cols-3 gap-2 shrink-0">
            {tiles.map((t, idx) => {
              const tileP = easeOutCubic(prog(1000 + idx * 80, 1240 + idx * 80));
              return (
                <div
                  key={t.label}
                  className="rounded-2xl bg-white/80 border border-white/95 shadow-xs px-2 py-2.5 text-center min-w-0"
                  style={{
                    opacity: tileP,
                    transform: `translateY(${(1 - tileP) * 14}px)`,
                    willChange: 'transform, opacity',
                  }}
                >
                  <p className="text-[9.5px] font-extrabold uppercase tracking-wide text-neutral-500 truncate">
                    {t.label}
                  </p>
                  <p className={`text-[12.5px] font-extrabold mt-1 leading-tight truncate ${t.accent}`}>
                    {t.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Privacy toggle for Best Habit name in card + shared PNG */}
          {recap.bestHabit && (
            <button
              type="button"
              disabled={!canToggleName}
              onClick={(e) => {
                e.stopPropagation();
                if (!canToggleName) return;
                hapticTap();
                setShowHabitName((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/65 border border-black/5 text-[11px] font-bold text-neutral-700 disabled:opacity-75 shrink-0"
              style={{
                opacity: msgAndBtnP,
                transform: `translateY(${(1 - msgAndBtnP) * 8}px)`,
              }}
            >
              {bestIsPrivate ? (
                <>
                  <Lock className="w-3 h-3 text-neutral-500" />
                  Private streak stays hidden when sharing
                </>
              ) : showHabitName ? (
                <>
                  <EyeOff className="w-3 h-3" />
                  Hide habit name
                </>
              ) : (
                <>
                  <Eye className="w-3 h-3" />
                  Show habit name
                </>
              )}
            </button>
          )}

          {/* 6. Warm one-line message */}
          <div
            className="text-center px-2 shrink-0"
            style={{
              opacity: msgAndBtnP,
              transform: `translateY(${(1 - msgAndBtnP) * 10}px)`,
              willChange: 'transform, opacity',
            }}
          >
            <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#262626] leading-snug">
              {recap.slips === 0 && (
                <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: card.stubBg }} />
              )}
              <span>{recap.message}</span>
            </p>
          </div>
        </div>

        {/* 7. Bottom actions: Share (primary), Save, Close */}
        <div
          className="px-5 pt-2 shrink-0 space-y-2"
          style={{
            opacity: msgAndBtnP,
            transform: `translateY(${(1 - msgAndBtnP) * 12}px)`,
            willChange: 'transform, opacity',
          }}
        >
          {feedback && (
            <p
              className={`text-center text-[11.5px] font-bold ${
                feedback.tone === 'ok' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {feedback.text}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={(e) => {
                e.stopPropagation();
                void handleExport('share');
              }}
              className="flex-1 h-12 rounded-2xl text-white font-extrabold text-[14px] flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform disabled:opacity-60"
              style={{ backgroundColor: '#171717' }}
            >
              <Share2 className="w-4 h-4" />
              {busyAction === 'share' ? 'Preparing…' : 'Share'}
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={(e) => {
                e.stopPropagation();
                void handleExport('save');
              }}
              className="h-12 px-4 rounded-2xl bg-white/85 border border-black/10 text-[#171717] font-extrabold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {busyAction === 'save' ? '…' : 'Save'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="h-12 px-3.5 rounded-2xl bg-white/60 border border-black/5 text-neutral-700 font-bold text-[13px] active:scale-[0.98] transition-transform"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
