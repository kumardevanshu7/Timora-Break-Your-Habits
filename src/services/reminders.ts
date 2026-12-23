import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const REMINDER_NOTIFICATION_ID = 7001;
const REMINDER_CHANNEL_ID = 'timora-daily-alarm-v2';

interface TimoraAlarmNativePlugin {
  scheduleDaily(opts: { hour: number; minute: number }): Promise<{
    scheduled: boolean;
    exactAllowed?: boolean;
    fullScreenAllowed?: boolean;
  }>;
  cancelDaily(): Promise<{ cancelled: boolean }>;
  scheduleTest(opts: { seconds: number }): Promise<{
    scheduled: boolean;
    exactAllowed?: boolean;
    fullScreenAllowed?: boolean;
  }>;
  getAlarmStatus(): Promise<{ exactAllowed: boolean; fullScreenAllowed: boolean }>;
  openFullScreenSettings(): Promise<{ opened: boolean }>;
}

const TimoraAlarm = registerPlugin<TimoraAlarmNativePlugin>('TimoraAlarm');

export interface ReminderSyncResult {
  enabled: boolean;
  permissionDenied?: boolean;
  needsOverlayPermission?: boolean;
  message?: string;
}

function parseTimeHHMM(time: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return { hour: 20, minute: 30 };
  const hour = Math.max(0, Math.min(23, parseInt(m[1], 10)));
  const minute = Math.max(0, Math.min(59, parseInt(m[2], 10)));
  return { hour, minute };
}

/**
 * Schedules or cancels Timora's exact daily alarm overlay on Android.
 * Uses native AlarmManager.setAlarmClock() + full-screen Activity overlay so it wakes
 * the screen and overlaps reliably like a real alarm (survives Doze mode & reboot).
 */
export async function syncDailyReminderNotification(
  enabled: boolean,
  time: string
): Promise<ReminderSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    return { enabled };
  }

  // Cancel any older Capacitor LocalNotifications entry to prevent duplicate alerts
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: REMINDER_NOTIFICATION_ID }],
    });
  } catch {
    // ignore
  }

  if (!enabled) {
    if (Capacitor.getPlatform() === 'android') {
      try {
        await TimoraAlarm.cancelDaily();
      } catch {
        // ignore
      }
    }
    return { enabled: false };
  }

  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') {
      return {
        enabled: false,
        permissionDenied: true,
        message:
          'Notifications are disabled. Allow notifications in Android Settings for daily alarms.',
      };
    }

    const { hour, minute } = parseTimeHHMM(time);

    if (Capacitor.getPlatform() === 'android') {
      const res = await TimoraAlarm.scheduleDaily({ hour, minute });
      if (res.fullScreenAllowed === false) {
        return {
          enabled: true,
          needsOverlayPermission: true,
          message:
            'Alarm scheduled! Allow "Full-screen notifications" so it pops directly over your screen like an alarm.',
        };
      }
      if (res.exactAllowed === false) {
        return {
          enabled: true,
          needsOverlayPermission: true,
          message:
            'Alarm scheduled! Enable "Alarms & reminders" for exact-minute firing.',
        };
      }
      return { enabled: true };
    }

    // iOS fallback via LocalNotifications
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: 'Daily Habit Alarm',
      description: 'Alarm-style daily check-in reminder to protect your Timora streaks',
      importance: 5,
    }).catch(() => {});

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'Time to protect your streak!',
          body: 'Open Timora to check your live 24h timers.',
          channelId: REMINDER_CHANNEL_ID,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
          smallIcon: 'ic_stat_timora',
        },
      ],
    });

    return { enabled: true };
  } catch {
    return {
      enabled: false,
      message: 'Could not schedule alarm right now. Please try again.',
    };
  }
}

/** Fires a real test alarm overlay in 5 seconds so users can verify screen overlap instantly. */
export async function triggerTestAlarmIn5Seconds(): Promise<{
  ok: boolean;
  needsOverlayPermission?: boolean;
  message: string;
}> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return {
      ok: false,
      message: 'Test alarm overlay runs on the installed Android app.',
    };
  }
  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') {
      return {
        ok: false,
        message: 'Allow notifications first so the alarm can fire.',
      };
    }
    const res = await TimoraAlarm.scheduleTest({ seconds: 5 });
    return {
      ok: true,
      needsOverlayPermission: res.fullScreenAllowed === false || res.exactAllowed === false,
      message:
        res.fullScreenAllowed === false
          ? 'Test alarm set for 5s! Lock your screen or switch apps. Tap "Allow overlay" for full-screen takeover.'
          : 'Test alarm set for 5s! Lock your phone or minimize Timora to see it pop up.',
    };
  } catch {
    return { ok: false, message: 'Could not schedule test alarm.' };
  }
}

export async function openAlarmOverlaySettings(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  try {
    await TimoraAlarm.openFullScreenSettings();
  } catch {
    // ignore
  }
}

/**
 * Re-checks live Android alarm permissions so stale warning banners disappear
 * immediately after the user grants "Full-screen notifications" or "Alarms & reminders".
 */
export async function getAlarmPermissionNotice(): Promise<{
  needsOverlayPermission: boolean;
  message: string | null;
}> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return { needsOverlayPermission: false, message: null };
  }
  try {
    const status = await TimoraAlarm.getAlarmStatus();
    if (!status.fullScreenAllowed) {
      return {
        needsOverlayPermission: true,
        message:
          'Alarm scheduled! Allow "Full-screen notifications" so it pops directly over your screen like an alarm.',
      };
    }
    if (!status.exactAllowed) {
      return {
        needsOverlayPermission: true,
        message:
          'Alarm scheduled! Enable "Alarms & reminders" for exact-minute firing.',
      };
    }
    return { needsOverlayPermission: false, message: null };
  } catch {
    return { needsOverlayPermission: false, message: null };
  }
}
