import React, { useState } from 'react';
import { CalendarDays, Clock, Flame, Plus, Settings, User } from 'lucide-react';
import type { ActiveTab } from '../types';
import { assetUrl } from '../utils/assetUrl';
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
 * Animated custom Red Flame icon unlocked inside the bottom nav at Day 9+.
 */
const AnimatedFireballIcon: React.FC<{ active: boolean; compact: boolean }> = ({
  active,
  compact,
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <Flame
        aria-hidden="true"
        className={`${compact ? 'w-[18px] h-[18px]' : 'w-[20px] h-[20px]'} text-[#EA580C] fill-orange-400 animate-fire-flicker`}
      />
    );
  }
  return (
    <img
      src={assetUrl('icons/flame.png')}
      alt=""
      aria-hidden="true"
      onError={() => setFailed(true)}
      className={`${compact ? 'w-[18px] h-[18px]' : 'w-[20px] h-[20px]'} object-contain animate-fire-flicker ${
        active
          ? 'drop-shadow-[0_2px_6px_rgba(239,68,68,0.65)]'
          : 'drop-shadow-[0_1px_4px_rgba(239,68,68,0.4)]'
      }`}
    />
  );
};

/**
 * Floating pill bottom navigation bar + circular green "+" button.
 * Layout: Today | (Fire 9d+) | Calendar | Account | Settings  +  "+"
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  hasUpdateDot = false,
  showFireTab = false,
  fireStreakDays = 0,
  onChangeTab,
  onAdd,
}) => {
  const isFiveTabs = showFireTab;
  const items: Array<{ id: ActiveTab; label: string; Icon?: React.FC<{ className?: string }> }> = [
    { id: 'today', label: 'Today', Icon: Clock },
    ...(showFireTab ? [{ id: 'streak' as ActiveTab, label: `${fireStreakDays}d` }] : []),
    { id: 'calendar', label: isFiveTabs ? 'Cal' : 'Calendar', Icon: CalendarDays },
    { id: 'account', label: 'Account', Icon: User },
    { id: 'settings', label: isFiveTabs ? 'Set' : 'Settings', Icon: Settings },
  ];

  const activeIndex = Math.max(
    0,
    items.findIndex((it) => it.id === activeTab)
  );
  const isActiveFire = activeTab === 'streak';

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-center px-3.5 pointer-events-none"
      style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}
    >
      <div className={`w-full max-w-[426px] flex items-center ${isFiveTabs ? 'gap-2' : 'gap-2.5'} pointer-events-auto`}>
        {/* Floating pill tabs with smooth sliding active indicator */}
        <nav
          aria-label="Primary Navigation"
          className="relative flex-1 h-[62px] rounded-full bg-white/95 backdrop-blur-xl shadow-pill border border-neutral-200/70 p-1.5 flex items-center justify-between"
        >
          <span
            aria-hidden="true"
            className={`absolute top-1.5 bottom-1.5 left-1.5 rounded-full pointer-events-none will-change-transform transition-[transform,background-color,box-shadow] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isActiveFire
                ? 'bg-gradient-to-br from-[#FFF1DB] to-[#FFE0CC] shadow-sm ring-1 ring-orange-300/70'
                : 'bg-[#94F2AE] shadow-sm'
            }`}
            style={{
              width: `calc((100% - 12px) / ${items.length})`,
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />

          {items.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const isFire = id === 'streak';
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                aria-label={
                  isFire
                    ? `Fire streak ${fireStreakDays} days`
                    : id === 'calendar'
                      ? 'Calendar'
                      : id === 'settings'
                        ? 'Settings'
                        : label
                }
                onClick={() => {
                  hapticTap();
                  onChangeTab(id);
                }}
                className={`relative z-10 flex-1 min-w-0 h-full rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-250 active:scale-95 ${
                  active
                    ? isFire
                      ? 'text-[#C2410C]'
                      : 'text-[#11311A]'
                    : isFire
                      ? 'text-[#EA580C]'
                      : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                <div
                  className={`relative transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active ? 'scale-105' : 'scale-100'
                  }`}
                >
                  {isFire ? (
                    <AnimatedFireballIcon active={active} compact={isFiveTabs} />
                  ) : (
                    Icon && (
                      <Icon
                        className={`${isFiveTabs ? 'w-[17px] h-[17px]' : 'w-[18px] h-[18px]'} ${
                          active ? 'stroke-[2.3]' : 'stroke-[1.9]'
                        }`}
                      />
                    )
                  )}
                  {id === 'settings' && hasUpdateDot && (
                    <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                  )}
                </div>
                <span
                  className={`${
                    isFiveTabs ? 'text-[9.5px]' : 'text-[10px]'
                  } font-bold leading-none tabular-nums truncate max-w-full px-0.5 transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-85'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Separate floating circular mint-green "+" button */}
        <button
          type="button"
          aria-label="Add new habit to break"
          onClick={() => {
            hapticTap();
            onAdd();
          }}
          className={`${
            isFiveTabs ? 'w-[54px] h-[54px]' : 'w-[60px] h-[60px]'
          } rounded-full bg-[#94F2AE] text-[#11311A] shadow-fab flex items-center justify-center shrink-0 active:scale-90 transition-transform hover:brightness-95`}
        >
          <Plus className={`${isFiveTabs ? 'w-6 h-6' : 'w-7 h-7'} stroke-[2.2]`} />
        </button>
      </div>
    </div>
  );
};
