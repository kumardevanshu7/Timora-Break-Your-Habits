import React from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import type { ShopCardTheme } from '../config/xpShop';

interface GreetingTicketCardProps {
  theme: ShopCardTheme;
  /** Optional custom subtitle override (e.g. user name + level on Settings preview) */
  subtitle?: string;
  /** Optional title override */
  title?: string;
  /** Background color behind the ticket stub notches so cutouts blend seamlessly */
  notchBg?: string;
  /** Visual state badge inside the notched stub */
  stateLabel?: string;
  stateKind?: 'equipped' | 'owned' | 'locked' | 'preview';
  /** Compact size for Settings showcase vs full Museum showcase inside XP Shop */
  compact?: boolean;
  /** Optional tiny mark inside upper cream plate (e.g. "Lv 12 • 480 XP") */
  plateBadge?: string;
  onClick?: () => void;
}

/**
 * Tactile layered frosted ticket greeting card inspired by the user's reference:
 * - Translucent rounded outer shell fading from dark charcoal glass into rich accent gradient
 * - Warm cream inner display plate with bold italicized gradient wordmark
 * - Crisp lower gradient footer with title + subtitle
 * - Bottom notched ticket stub with semicircular left & right cutouts
 */
export const GreetingTicketCard: React.FC<GreetingTicketCardProps> = ({
  theme,
  subtitle,
  title,
  notchBg = '#1C1C1E',
  stateLabel,
  stateKind = 'preview',
  compact = false,
  plateBadge,
  onClick,
}) => {
  const outerPad = compact ? 'p-[6px] pb-3' : 'p-[10px] pb-5';
  const plateHeight = compact ? 'h-[88px]' : 'h-[192px]';
  const wordmarkSize = compact ? 'text-[18px]' : 'text-[42px]';
  const titleSize = compact ? 'text-[12.5px]' : 'text-[20px]';
  const subSize = compact ? 'text-[9.5px]' : 'text-[12.5px]';
  const stubHeight = compact ? 'h-[28px]' : 'h-[48px]';
  const stubWidth = compact ? 'w-[78%]' : 'w-[80%]';
  const notchSize = compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={
        onClick
          ? `${title ?? theme.name}${stateLabel ? `, ${stateLabel}` : ''}`
          : undefined
      }
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative flex flex-col items-center select-none ${
        onClick ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''
      }`}
    >
      {/* Main layered frosted glass greeting card */}
      <div
        className={`relative z-10 w-full ${compact ? 'rounded-[20px]' : 'rounded-[28px]'} ${outerPad} overflow-hidden shadow-[0_18px_42px_rgba(0,0,0,0.42)]`}
        style={{
          background: theme.shellGradient,
          border: `1.5px solid ${theme.borderColor}`,
        }}
      >
        {/* Subtle glass highlight along top edge */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-30"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, transparent 100%)',
          }}
        />

        {/* Upper warm ivory rounded plate */}
        <div
          className={`relative w-full ${plateHeight} ${compact ? 'rounded-[14px] px-1.5' : 'rounded-[20px] px-3'} flex flex-col items-center justify-center overflow-hidden shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_4px_14px_rgba(0,0,0,0.12)]`}
          style={{ backgroundColor: theme.plateBg }}
        >
          {plateBadge && (
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/[0.06] text-[9.5px] font-bold text-neutral-600 tracking-wide">
              {plateBadge}
            </span>
          )}
          <span
            className={`${wordmarkSize} font-serif italic font-bold tracking-[-0.03em] leading-none bg-clip-text text-transparent max-w-full text-center`}
            style={{ backgroundImage: theme.wordmarkGradient }}
          >
            {theme.wordmark}
          </span>
        </div>

        {/* Lower gradient footer caption */}
        <div className={`${compact ? 'px-2 pt-2.5' : 'px-3 pt-4'} text-left`}>
          <p className={`${titleSize} font-bold text-white leading-tight tracking-[-0.015em] truncate`}>
            {title ?? theme.name}
          </p>
          <p className={`${subSize} font-medium text-white/80 leading-snug truncate mt-0.5`}>
            {subtitle ?? theme.subtitle}
          </p>
        </div>
      </div>

      {/* Bottom notched ticket stub peeking out underneath */}
      <div
        className={`relative -mt-1.5 ${stubWidth} ${stubHeight} ${compact ? 'rounded-b-[14px]' : 'rounded-b-[18px]'} flex items-center justify-center gap-1.5 shadow-[0_10px_22px_rgba(0,0,0,0.3)]`}
        style={{ backgroundColor: theme.stubBg, color: theme.stubInk }}
      >
        {/* Left & right semicircular ticket cutouts */}
        <span
          aria-hidden="true"
          className={`absolute top-1/2 -left-1.5 -translate-y-1/2 ${notchSize} rounded-full`}
          style={{ backgroundColor: notchBg }}
        />
        <span
          aria-hidden="true"
          className={`absolute top-1/2 -right-1.5 -translate-y-1/2 ${notchSize} rounded-full`}
          style={{ backgroundColor: notchBg }}
        />

        {stateKind === 'equipped' ? (
          <Check className={compact ? 'w-3.5 h-3.5 stroke-[3]' : 'w-4 h-4 stroke-[3]'} />
        ) : stateKind === 'locked' ? (
          <Lock className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
        ) : (
          <Sparkles className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        )}
        <span className={`${compact ? 'text-[10px]' : 'text-[12.5px]'} font-extrabold tracking-wide uppercase`}>
          {stateLabel ?? (theme.costXp === 0 ? 'Free' : `${theme.costXp} XP`)}
        </span>
      </div>
    </div>
  );
};
