import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const REMINDER_NOTIFICATION_ID = 7001;
const REMINDER_CHANNEL_ID = 'timora-daily-reminder';

export interface ReminderSyncResult {
  enabled: boolean;
  permissionDenied?: boolean;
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
 * Schedules or cancels Timora's repeating daily local notification on Android/iOS.
 * On web preview, stores preference silently without crashing.
 */
export async function syncDailyReminderNotification(
  enabled: boolean,
  time: string
): Promise<ReminderSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    return { enabled };
  }

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: REMINDER_NOTIFICATION_ID }],
    });
  } catch {
    // Ignore if none was previously scheduled
  }

  if (!enabled) {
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
        message: 'Notifications are disabled. Allow notifications in Android Settings to get daily check-in nudges.',
      };
    }

    if (Capacitor.getPlatform() === 'android') {
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL_ID,
        name: 'Daily Habit Reminders',
        description: 'Gentle daily check-in reminder to protect your Timora streaks',
        importance: 3,
      }).catch(() => {});
    }

    const { hour, minute } = parseTimeHHMM(time);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'Time to check in with Timora',
          body: 'Log your clean day and keep your evolution streak moving forward!',
          channelId: REMINDER_CHANNEL_ID,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
          smallIcon: 'ic_launcher',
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
