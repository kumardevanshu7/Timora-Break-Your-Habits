import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { format } from 'date-fns';

/**
 * Returns a reactive current Date and `YYYY-MM-DD` key that updates cleanly
 * across local midnight, tab focus, visibilitychange, and Android app resume.
 */
export function useCurrentDateKey(): { todayISO: string; currentDate: Date } {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  useEffect(() => {
    let midnightTimer: number | null = null;

    const refreshIfChanged = () => {
      const now = new Date();
      setCurrentDate((prev) => {
        const prevKey = format(prev, 'yyyy-MM-dd');
        const nextKey = format(now, 'yyyy-MM-dd');
        return prevKey === nextKey ? prev : now;
      });
    };

    const scheduleMidnight = () => {
      if (midnightTimer !== null) window.clearTimeout(midnightTimer);
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1,
        0
      );
      const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
      midnightTimer = window.setTimeout(() => {
        refreshIfChanged();
        scheduleMidnight();
      }, delay);
    };

    scheduleMidnight();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshIfChanged();
        scheduleMidnight();
      }
    };
    const onFocus = () => {
      refreshIfChanged();
      scheduleMidnight();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    let cancelled = false;
    let capListenerRemove: (() => void) | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          refreshIfChanged();
          scheduleMidnight();
        }
      })
        .then((h) => {
          if (cancelled) {
            h.remove().catch(() => {});
            return;
          }
          capListenerRemove = () => {
            h.remove().catch(() => {});
          };
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (midnightTimer !== null) window.clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      if (capListenerRemove) capListenerRemove();
    };
  }, []);

  return { todayISO: format(currentDate, 'yyyy-MM-dd'), currentDate };
}
