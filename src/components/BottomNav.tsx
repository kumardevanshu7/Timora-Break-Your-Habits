import React from 'react';
import { CalendarDays, Clock, Plus, Settings } from 'lucide-react';
import type { ActiveTab } from '../types';
import { hapticTap } from '../utils/haptics';

interface BottomNavProps {
  activeTab: ActiveTab;
  hasUpdateDot?: boolean;
  onChangeTab: (tab: ActiveTab) => void;
  onAdd: () => void;
}

/**
 * Exact floating pill bottom navigation bar + circular green "+" button from pic 1.
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  hasUpdateDot = false,
  onChangeTab,
  onAdd,
}) => {
  const items: Array<{ id: ActiveTab; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'today', label: 'Today', Icon: Clock },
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
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onChangeTab(id);
                }}
                className={`flex-1 h-full rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-300 ${
                  active
                    ? 'bg-[#94F2AE] text-[#11311A] shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-[18px] h-[18px] ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  {id === 'settings' && hasUpdateDot && (
                    <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                  )}
                </div>
                <span className="text-[10.5px] font-semibold leading-none">{label}</span>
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
