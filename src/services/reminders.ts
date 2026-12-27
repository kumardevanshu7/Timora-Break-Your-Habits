import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { IS_PLAY_BUILD } from '../config/legal';

const REMINDER_NOTIFICATION_ID = 7001;
const TEST_NOTIFICATION_ID = 7002;
const REMINDER_CHANNEL_ID = 'timora-daily-reminder-v1';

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

function parseTimeHHMM(time: unknown): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? '').trim());
  if (!m) return { hour: 20, minute: 30 };
  const hour = Math.max(0, Math.min(23, parseInt(m[1], 10)));
  const minute = Math.max(0, Math.min(59, parseInt(m[2], 10)));
  return { hour, minute };
}

async function ensureStandardReminderChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  await LocalNotifications.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'Daily Habit Reminders',
    description: 'Gentle daily check-in nudge to protect your Timora streaks',
    importance: 4, // High banner + sound, NOT full-screen takeover
    vibration: true,
  }).catch(() => {});
}

/**
 * Schedules or cancels Timora's daily reminder.
 * - On Google Play builds (`IS_PLAY_BUILD`): strictly uses standard `@capacitor/local-notifications`
 *   (requires only `POST_NOTIFICATIONS` — zero full-screen/exact-alarm permissions).
 * - On direct sideload builds: uses native `TimoraAlarm` alarm overlay when enabled.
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
    if (!IS_PLAY_BUILD && Capacitor.getPlatform() === 'android') {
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
        message: 'Notifications are disabled. Allow notifications in Settings for daily reminders.',
      };
    }

    const { hour, minute } = parseTimeHHMM(time);

    if (!IS_PLAY_BUILD && Capacitor.getPlatform() === 'android') {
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

    // Standard notification path (Google Play Android + iOS)
    const isAndroid = Capacitor.getPlatform() === 'android';
    if (isAndroid) {
      await ensureStandardReminderChannel();
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'Time to protect your streak!',
          body: 'Open Timora to check your live 24h timers.',
          ...(isAndroid
            ? { channelId: REMINDER_CHANNEL_ID, smallIcon: 'ic_stat_timora' }
            : {}),
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    });

    return { enabled: true };
  } catch {
    return {
      enabled: false,
      message: 'Could not schedule reminder right now. Please try again.',
    };
  }
}

/** Fires a test alert in 5 seconds (standard notification on Play; alarm overlay on sideload). */
export async function triggerTestAlarmIn5Seconds(): Promise<{
  ok: boolean;
  needsOverlayPermission?: boolean;
  message: string;
}> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return {
      ok: false,
      message: 'Test reminder runs on the installed Android app.',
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
        message: 'Allow notifications first so the reminder can fire.',
      };
    }
    if (IS_PLAY_BUILD) {
      await ensureStandardReminderChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIFICATION_ID,
            title: 'Timora Reminder Test',
            body: 'Your daily habit reminders are working!',
            channelId: REMINDER_CHANNEL_ID,
            smallIcon: 'ic_stat_timora',
            schedule: { at: new Date(Date.now() + 5000) },
          },
        ],
      });
      return { ok: true, message: 'Test reminder set for 5 seconds!' };
    }
    const res = await TimoraAlarm.scheduleTest({ seconds: 5 });
    return {
      ok: true,
      needsOverlayPermission: res.fullScreenAllowed === false || res.exactAllowed === false,
      message:
        res.fullScreenAllowed === false
          ? 'Test alarm set for 5s! Lock your screen or switch apps. Tap "Open reminder settings" for full-screen alerts.'
          : 'Test alarm set for 5s! Lock your phone or minimize Timora to see it pop up.',
    };
  } catch {
    return { ok: false, message: 'Could not schedule test reminder.' };
  }
}

export async function openAlarmOverlaySettings(): Promise<void> {
  if (IS_PLAY_BUILD || !Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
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
  if (IS_PLAY_BUILD || !Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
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
