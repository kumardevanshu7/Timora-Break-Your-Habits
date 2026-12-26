export type DistChannel = 'sideload' | 'play';

/**
 * Distribution channel flag set at build time via `VITE_DIST_CHANNEL`.
 * Defaults fail-safe to `'play'` so a missing env var can NEVER ship
 * sideload OTA updater code in a Play Store build.
 * - `'play'` (default): Google Play build — disables self-updating & APK install prompts.
 * - `'sideload'`: Direct APK distribution (opt-in via `VITE_DIST_CHANNEL=sideload`).
 */
export const DIST_CHANNEL: DistChannel =
  import.meta.env?.VITE_DIST_CHANNEL === 'sideload' ? 'sideload' : 'play';

export const IS_PLAY_BUILD = DIST_CHANNEL === 'play';

export const LIVE_SITE_URL = 'https://timora-ari.vercel.app';
export const SUPPORT_EMAIL = 'kumardevanshu3001@gmail.com';
export const COMPANY_NAME = 'Arigato Labs';
export const FOUNDER_NAME = 'Kumar Devanshu';
export const COPYRIGHT_LINE = 'Copyright © 2026 Arigato Labs. All Rights Reserved.';

/**
 * Live legal & account pages hosted on Vercel (`website/public/*.html`).
 * Can also be overridden at build time via VITE_* env vars.
 */
export const PRIVACY_POLICY_URL: string =
  import.meta.env?.VITE_PRIVACY_POLICY_URL || `${LIVE_SITE_URL}/privacy.html`;

export const TERMS_URL: string =
  import.meta.env?.VITE_TERMS_URL || `${LIVE_SITE_URL}/terms.html`;

export const DISCLAIMER_URL: string =
  import.meta.env?.VITE_DISCLAIMER_URL || `${LIVE_SITE_URL}/disclaimer.html`;

export const REFUND_POLICY_URL: string =
  import.meta.env?.VITE_REFUND_POLICY_URL || `${LIVE_SITE_URL}/refund.html`;

export const ACCOUNT_DELETION_URL: string =
  import.meta.env?.VITE_ACCOUNT_DELETION_URL || `${LIVE_SITE_URL}/delete-account.html`;

export const ABOUT_URL: string = `${LIVE_SITE_URL}/about.html`;
export const CONTACT_URL: string = `${LIVE_SITE_URL}/contact.html`;

export const PLAY_STORE_URL: string =
  import.meta.env?.VITE_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.arigatolabs.timora';

export const MIN_USER_AGE = 13;

/** Only this verified Google account sees and can use Demo +1 Day testing controls. */
export const DEMO_ADMIN_EMAILS = ['kumardevanshu3001@gmail.com'] as const;

export function isDemoAdminEmail(
  email?: string | null,
  isPlayBuild: boolean = IS_PLAY_BUILD
): boolean {
  if (isPlayBuild) return false;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (DEMO_ADMIN_EMAILS as readonly string[]).includes(normalized);
}
