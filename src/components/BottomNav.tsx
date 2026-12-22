import React from 'react';
import { CalendarDays, Clock, Plus, Settings } from 'lucide-react';
import type { ActiveTab } from '../types';
import { hapticTap } from '../utils/haptics';

interface BottomNavProps {
  activeTab: ActiveTab;
  hasUpdateDot?: boolean;
  showFireTab?: boolean;
  fireStreakDays?: number;
  onChangeTab: (tab: ActiveTab) => void;
  onAdd: () => void;
}

/**
 * Animated dual-layer flame icon unlocked inside the bottom nav at Day 9+ of a NoFap habit.
 */
const AnimatedFireballIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 28 28"
    className={`w-[20px] h-[20px] animate-fire-flicker ${
      active ? 'drop-shadow-[0_2px_6px_rgba(255,106,0,0.6)]' : 'drop-shadow-[0_1px_4px_rgba(255,106,0,0.4)]'
    }`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="navFireOuter" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFE047" />
        <stop offset="55%" stopColor="#FF9500" />
        <stop offset="100%" stopColor="#FF4500" />
      </linearGradient>
    </defs>
    <path
      d="M14 2 C10.8 6.4 6.5 8.5 6.2 14.8 C6 21.2 9.8 25.5 14 25.5 C19 25.5 22.3 21 21.5 14.2 C20.8 9.2 18.2 6.8 16.7 4.8 C16.3 6.8 15.4 7.8 14.4 7.8 C15.1 5.6 14.9 3.6 14 2 Z"
      fill="url(#navFireOuter)"
    />
    <path
      d="M14 13 C12.2 15.5 10.6 17 10.6 19.3 C10.6 21.5 12.1 23 14 23 C15.9 23 17.4 21.5 17.4 19.3 C17.4 17 15.8 15.5 14 13 Z"
      fill="#FFF9E6"
    />
  </svg>
);

/**
 * Floating pill bottom navigation bar + circular green "+" button.
 * Dynamically reveals the animated Fireball tab once a NoFap/retention habit hits Day 9+!
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  hasUpdateDot = false,
  showFireTab = false,
  fireStreakDays = 0,
  onChangeTab,
  onAdd,
}) => {
  const items: Array<{ id: ActiveTab; label: string; Icon?: React.FC<{ className?: string }> }> = [
    { id: 'today', label: 'Today', Icon: Clock },
    ...(showFireTab ? [{ id: 'streak' as ActiveTab, label: `${fireStreakDays}d` }] : []),
    { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-center px-4 pointer-events-none"
      style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}
    >
      <div className="w-full max-w-[420px] flex items-center gap-3 pointer-events-auto">
        {/* Floating pill tabs */}
        <nav
          aria-label="Primary Navigation"
          className="flex-1 h-[62px] rounded-full bg-white/95 backdrop-blur-xl shadow-pill border border-neutral-200/70 p-1.5 flex items-center justify-between"
        >
          {items.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const isFire = id === 'streak';
            return (
              <button
                key={id}
                type="button"
                aria-label={isFire ? `Fire streak ${fireStreakDays} days` : label}
                onClick={() => {
                  hapticTap();
                  onChangeTab(id);
                }}
                className={`flex-1 h-full rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-300 ${
                  active
                    ? isFire
                      ? 'bg-gradient-to-br from-[#FFF1DB] to-[#FFE0CC] text-[#C2410C] shadow-sm ring-1 ring-orange-300/70'
                      : 'bg-[#94F2AE] text-[#11311A] shadow-sm'
                    : isFire
                      ? 'text-[#EA580C]'
                      : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                <div className="relative">
                  {isFire ? (
                    <AnimatedFireballIcon active={active} />
                  ) : (
                    Icon && <Icon className={`w-[18px] h-[18px] ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  )}
                  {id === 'settings' && hasUpdateDot && (
                    <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                  )}
                </div>
                <span className="text-[10.5px] font-bold leading-none tabular-nums">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Separate floating circular mint-green "+" button (pic 1) */}
        <button
          type="button"
          aria-label="Add new habit to break"
          onClick={() => {
            hapticTap();
            onAdd();
          }}
          className="w-[62px] h-[62px] rounded-full bg-[#94F2AE] text-[#11311A] shadow-fab flex items-center justify-center shrink-0 active:scale-90 transition-transform hover:brightness-95"
        >
          <Plus className="w-7 h-7 stroke-[2.2]" />
        </button>
      </div>
    </div>
  );
};
