export type DistChannel = 'sideload' | 'play';

/**
 * Distribution channel flag set at build time via `VITE_DIST_CHANNEL`.
 * - `'sideload'` (default): Direct APK distribution with in-app OTA updater enabled.
 * - `'play'`: Google Play build — disables self-updating & APK install prompts.
 */
export const DIST_CHANNEL: DistChannel =
  import.meta.env?.VITE_DIST_CHANNEL === 'play' ? 'play' : 'sideload';

export const IS_PLAY_BUILD = DIST_CHANNEL === 'play';

/**
 * Replace with your live hosted URLs before publishing to Google Play Console.
 * Can also be injected at build time via VITE_PRIVACY_POLICY_URL / VITE_ACCOUNT_DELETION_URL.
 */
export const PRIVACY_POLICY_URL: string =
  import.meta.env?.VITE_PRIVACY_POLICY_URL ||
  'https://github.com/kumardevanshu7/Timora-Break-Your-Habits#privacy-policy';

export const ACCOUNT_DELETION_URL: string =
  import.meta.env?.VITE_ACCOUNT_DELETION_URL ||
  'https://github.com/kumardevanshu7/Timora-Break-Your-Habits#account-deletion';

export const PLAY_STORE_URL: string =
  import.meta.env?.VITE_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.arigatolabs.timora';

export const MIN_USER_AGE = 13;

/** Only this verified Google account sees and can use Demo +1 Day testing controls. */
export const DEMO_ADMIN_EMAILS = ['kumardevanshu3001@gmail.com'] as const;

export function isDemoAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (DEMO_ADMIN_EMAILS as readonly string[]).includes(normalized);
}
