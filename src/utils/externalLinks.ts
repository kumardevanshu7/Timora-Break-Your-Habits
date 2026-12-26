import { Capacitor, registerPlugin } from '@capacitor/core';

interface TimoraLinksNativePlugin {
  openExternalUrl(opts: { url: string }): Promise<{ opened: boolean }>;
}

const NativeLinks = registerPlugin<TimoraLinksNativePlugin>('TimoraLinks');

function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.toLowerCase().startsWith('mailto:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Opens external `https:` legal/support URLs and `mailto:` links cleanly outside
 * the Android WebView (system browser / mail app), with safe web fallback.
 */
export async function openExternalUrl(url: string): Promise<boolean> {
  if (!isSafeExternalUrl(url)) return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await NativeLinks.openExternalUrl({ url });
      if (res.opened) return true;
    } catch {
      // fall through to browser fallback
    }
  }

  try {
    if (url.toLowerCase().startsWith('mailto:')) {
      window.location.href = url;
      return true;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  } catch {
    return false;
  }
}
