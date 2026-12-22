import React, { useEffect, useRef, useState } from 'react';

const REST_LENGTH = 72; // px from top border pin to mascot grip point
const STIFFNESS = 148; // Softer, more flexible elastic cord (juicy bouncy feel!)
const DAMPING = 3.8; // Longer, livelier 5-6 swing/bounce settle
const MAX_DT = 0.032; // Clamp dt so tab-switching never explodes physics

// Escalating pull-by-pull personality messages (Pull 1, 2, 3, 4, 5, 6, 7+!)
const PULL_MESSAGES: string[] = [
  'Weeee! Again! ✨',
  'Oye! Phir se? 😂',
  'Bhai mera haath dard ho rha! 😭',
  'Pakka aakhiri baar na? 😤',
  'Okay okay, I am a yo-yo now 🪀',
  'Habit break chhod ke yahi karega? 😆',
  'Super Saiyan charge ho rha! ⚡',
  'Download button neeche hai bro 👇',
  'Day 365 tak aise hi kheench! 🔥',
];

const HOLD_EXTREME_MSG = 'Bas bas rassi toot jayegi! 😅';

/**
 * Interactive hanging Timora mascot with ultra-flexible 2D spring-pendulum physics,
 * curved quadratic-Bézier whip cord (secondary lag spring), big volume-conserving
 * squash & stretch, mouse + touch support, and escalating 1/2/3/4/5+ pull dialogue!
 */
export const InteractiveHangingMascot: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const glowPathRef = useRef<SVGPathElement | null>(null);
  const mascotWrapRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);

  const [hasPulledOnce, setHasPulledOnce] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [bubble, setBubble] = useState<{ text: string; count?: number; key: number } | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);

  // Physics state stored purely in ref (zero React re-renders during drag/oscillation!)
  const phys = useRef({
    x: 0,
    y: REST_LENGTH,
    vx: 0,
    vy: 0,
    // Secondary midpoint spring for flexible curved whip-cord physics!
    ctrlX: 0,
    ctrlY: REST_LENGTH * 0.5,
    ctrlVx: 0,
    ctrlVy: 0,
    isDragging: false,
    pointerId: -1,
    grabOffsetX: 0,
    grabOffsetY: 0,
    lastPx: 0,
    lastPy: 0,
    lastPt: 0,
    idlePhase: 0,
    isSettled: false,
    maxPullTension: 0,
    warnedExtreme: false,
    pullCount: 0,
    anchorClientX: 0,
    anchorClientY: 0,
  });

  const showBubble = (text: string, ms = 1850, count?: number) => {
    setBubble({ text, count, key: Date.now() + Math.random() });
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubble(null), ms);
  };

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(MAX_DT, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const p = phys.current;

      if (!p.isDragging) {
        p.idlePhase += dt;

        const dx = p.x;
        const dy = p.y - REST_LENGTH;
        const dist = Math.hypot(dx, dy);

        // Soft, flexible bungee curve — stretches long and bounces playfully!
        const curLen = Math.hypot(p.x, p.y);
        const radialBoost = curLen > REST_LENGTH ? 1.28 : 0.78;

        const fx = -STIFFNESS * dx;
        const fy = -STIFFNESS * radialBoost * dy;

        const ax = fx - DAMPING * p.vx;
        const ay = fy - DAMPING * p.vy;

        p.vx += ax * dt;
        p.vy += ay * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Soft cushion near top mounting pin
        if (p.y < 14) {
          p.y = 14;
          if (p.vy < 0) p.vy *= -0.58;
        }

        const speed = Math.hypot(p.vx, p.vy);
        if (dist < 1.0 && speed < 3.5) {
          p.isSettled = true;
        }
        if (p.isSettled) {
          const gentleAngle = Math.sin(p.idlePhase * 1.55) * 0.11;
          p.x = Math.sin(gentleAngle) * REST_LENGTH;
          p.y = Math.cos(gentleAngle) * REST_LENGTH;
        }
      }

      // Secondary lag spring for the flexible cord control point (true whip & sag!)
      const endXLocal = p.x;
      const endYLocal = p.y + 2;
      const slack = Math.max(0, REST_LENGTH - Math.hypot(endXLocal, endYLocal));
      const targetCtrlX = endXLocal * 0.5;
      const targetCtrlY = endYLocal * 0.5 + slack * 0.68; // droops flexibly when pushed up/slack!
      const cAx = -110 * (p.ctrlX - targetCtrlX) - 7.5 * p.ctrlVx;
      const cAy = -110 * (p.ctrlY - targetCtrlY) - 7.5 * p.ctrlVy;
      p.ctrlVx += cAx * dt;
      p.ctrlVy += cAy * dt;
      p.ctrlX += p.ctrlVx * dt;
      p.ctrlY += p.ctrlVy * dt;

      // Compute current cord vector, tension, and exaggerated volume-conserving squash & stretch
      const curLen = Math.hypot(p.x, p.y);
      const stretchPx = curLen - REST_LENGTH;
      const tension = Math.max(0, Math.min(1, stretchPx / 210));

      const rawScaleY =
        stretchPx >= 0
          ? 1 + Math.min(0.56, (stretchPx / 310) * 0.56)
          : Math.max(0.68, 1 + (stretchPx / 120) * 0.32);
      const scaleX = 1 / Math.sqrt(rawScaleY);

      const angleDeg = (-Math.atan2(p.x, Math.max(18, p.y)) * 180) / Math.PI;
      const clampedAngle = Math.max(-72, Math.min(72, angleDeg * 0.84));

      // Quadratic Bézier cord path anchored pin (200,3) -> mascot raised fist (200+x, y+2)
      const cx = (200 + p.ctrlX).toFixed(1);
      const cy = (3 + p.ctrlY).toFixed(1);
      const ex = (200 + endXLocal).toFixed(1);
      const ey = endYLocal.toFixed(1);
      const dStr = `M 200 3 Q ${cx} ${cy} ${ex} ${ey}`;

      const strokeW = Math.max(0.95, 2.7 - tension * 1.65);
      const cordColor =
        tension > 0.62
          ? '#FACC15'
          : tension > 0.22
            ? '#38BDF8'
            : 'rgba(255, 255, 255, 0.58)';

      if (pathRef.current) {
        pathRef.current.setAttribute('d', dStr);
        pathRef.current.setAttribute('stroke-width', strokeW.toFixed(2));
        pathRef.current.setAttribute('stroke', cordColor);
      }
      if (glowPathRef.current) {
        glowPathRef.current.setAttribute('d', dStr);
        glowPathRef.current.setAttribute('stroke-opacity', (tension * 0.58).toFixed(2));
        glowPathRef.current.setAttribute('stroke', tension > 0.58 ? '#FACC15' : '#38BDF8');
      }

      if (mascotWrapRef.current) {
        mascotWrapRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-67%, -11px)`;
      }

      if (imgRef.current) {
        imgRef.current.style.transform = `rotate(${clampedAngle.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${rawScaleY.toFixed(3)})`;
      }

      if (auraRef.current) {
        const auraScale = 0.9 + tension * 0.95;
        auraRef.current.style.transform = `scale(${auraScale.toFixed(2)})`;
        auraRef.current.style.opacity = (0.35 + tension * 0.6).toFixed(2);
        auraRef.current.style.background =
          tension > 0.55
            ? 'radial-gradient(circle, rgba(250,204,21,0.58) 0%, rgba(250,204,21,0) 70%)'
            : 'radial-gradient(circle, rgba(56,189,248,0.48) 0%, rgba(56,189,248,0) 70%)';
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const box = containerRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const anchorX = rect.left + rect.width / 2;
    const anchorY = rect.top;

    const p = phys.current;
    p.isDragging = true;
    p.isSettled = false;
    p.pointerId = e.pointerId;
    p.anchorClientX = anchorX;
    p.anchorClientY = anchorY;
    p.grabOffsetX = e.clientX - (anchorX + p.x);
    p.grabOffsetY = e.clientY - (anchorY + p.y);
    p.lastPx = e.clientX;
    p.lastPy = e.clientY;
    p.lastPt = performance.now();
    p.vx = 0;
    p.vy = 0;
    p.maxPullTension = 0;
    p.warnedExtreme = false;

    setDragging(true);
    setHasPulledOnce(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    navigator.vibrate?.(10);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (!p.isDragging || e.pointerId !== p.pointerId) return;
    e.preventDefault();

    const now = performance.now();
    const rawX = e.clientX - p.grabOffsetX - p.anchorClientX;
    const rawY = e.clientY - p.grabOffsetY - p.anchorClientY;

    // Extra flexible wide rubber-band reach (almost full card width/height!)
    const maxReachX = Math.min(290, Math.max(150, window.innerWidth * 0.4));
    const dampedX = Math.tanh(rawX / 280) * maxReachX;
    const clampedRawY = Math.max(16, rawY);
    const stretchRaw = Math.max(0, clampedRawY - REST_LENGTH);
    const dampedY =
      clampedRawY <= REST_LENGTH
        ? clampedRawY
        : REST_LENGTH + Math.tanh(stretchRaw / 290) * 265;

    const dt = Math.max(0.008, (now - p.lastPt) / 1000);
    // Juicier inherited whip flick velocity!
    const curVx = ((e.clientX - p.lastPx) / dt) * 0.56;
    const curVy = ((e.clientY - p.lastPy) / dt) * 0.56;
    p.vx = p.vx * 0.35 + Math.max(-1250, Math.min(1250, curVx)) * 0.65;
    p.vy = p.vy * 0.35 + Math.max(-1250, Math.min(1250, curVy)) * 0.65;

    p.x = dampedX;
    p.y = dampedY;
    p.lastPx = e.clientX;
    p.lastPy = e.clientY;
    p.lastPt = now;

    const tension = Math.max(0, Math.min(1, (Math.hypot(p.x, p.y) - REST_LENGTH) / 210));
    p.maxPullTension = Math.max(p.maxPullTension, tension);

    // Playful live hold reaction when stretched really far!
    if (tension > 0.72 && !p.warnedExtreme) {
      p.warnedExtreme = true;
      showBubble(HOLD_EXTREME_MSG, 1400);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (!p.isDragging || e.pointerId !== p.pointerId) return;
    p.isDragging = false;
    p.pointerId = -1;
    setDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Trigger next escalating message on every real pull/flick!
    if (p.maxPullTension > 0.1 || Math.hypot(p.vx, p.vy) > 120) {
      p.pullCount += 1;
      navigator.vibrate?.(16);
      const msg = PULL_MESSAGES[(p.pullCount - 1) % PULL_MESSAGES.length];
      showBubble(msg, 2100, p.pullCount);
    }
  };

  return (
    <div
      ref={containerRef}
      className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[320px] z-30 pointer-events-none select-none overflow-visible"
    >
      {/* Flexible curved quadratic-Bézier SVG cord (1:1 CSS px mapping!) */}
      <svg
        width="400"
        height="320"
        viewBox="0 0 400 320"
        className="absolute inset-0 w-[400px] h-[320px] pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        <circle cx="200" cy="3" r="4" fill="#FACC15" />
        <path
          ref={glowPathRef}
          d={`M 200 3 Q 200 ${REST_LENGTH * 0.5 + 3} 200 ${REST_LENGTH + 2}`}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="9"
          strokeLinecap="round"
          strokeOpacity="0"
        />
        <path
          ref={pathRef}
          d={`M 200 3 Q 200 ${REST_LENGTH * 0.5 + 3} 200 ${REST_LENGTH + 2}`}
          fill="none"
          stroke="rgba(255,255,255,0.58)"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
      </svg>

      {/* Grabbable hanging mascot (mouse + finger touch-action: none!) */}
      <div
        ref={mascotWrapRef}
        role="button"
        tabIndex={0}
        aria-label="Pull and stretch Timora mascot"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const p = phys.current;
            p.isSettled = false;
            p.pullCount += 1;
            p.vy = 760;
            p.vx = (Math.random() - 0.5) * 580;
            setHasPulledOnce(true);
            const msg = PULL_MESSAGES[(p.pullCount - 1) % PULL_MESSAGES.length];
            showBubble(msg, 2000, p.pullCount);
          }
        }}
        style={{
          touchAction: 'none',
          left: '50%',
          top: 0,
          transform: `translate3d(0px, ${REST_LENGTH}px, 0) translate(-67%, -11px)`,
        }}
        className={`absolute pointer-events-auto flex items-center justify-center focus:outline-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          ref={auraRef}
          className="absolute inset-0 -m-3 rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.48) 0%, rgba(56,189,248,0) 70%)',
            opacity: 0.35,
          }}
        />

        {!hasPulledOnce && !dragging && (
          <span className="pointer-events-none absolute -right-[72px] top-8 rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white/80 whitespace-nowrap animate-pulse">
            Pull me ↓
          </span>
        )}

        {/* Escalating speech bubble with pull count pill (x2, x3, x4, x5...) */}
        {bubble && (
          <span
            key={bubble.key}
            className="anim-bubble-pop pointer-events-none absolute -bottom-8 left-1/2 inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] text-[#111113] px-3 py-1 text-[11px] font-extrabold shadow-xl whitespace-nowrap"
          >
            {bubble.count && bubble.count >= 2 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#111113] text-[#FACC15] text-[9.5px] tabular-nums">
                ×{bubble.count}
              </span>
            )}
            <span>{bubble.text}</span>
          </span>
        )}

        <img
          ref={imgRef}
          src="/mascot/flame-hanging.png"
          alt="Hanging Timora mascot — pull and stretch!"
          draggable={false}
          style={{ transformOrigin: '67% 13%' }}
          className="relative z-10 w-[86px] h-[86px] sm:w-[94px] sm:h-[94px] object-contain drop-shadow-[0_14px_26px_rgba(56,189,248,0.34)] pointer-events-none"
        />
      </div>
    </div>
  );
};
