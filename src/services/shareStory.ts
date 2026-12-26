import { Capacitor, registerPlugin } from '@capacitor/core';

interface TimoraShareNativePlugin {
  savePngToGallery(opts: { base64: string; fileName: string }): Promise<{
    saved: boolean;
    uri?: string;
    location?: string;
    error?: string;
  }>;
  sharePng(opts: { base64: string; fileName: string; text?: string }): Promise<{
    shared: boolean;
    uri?: string;
    error?: string;
  }>;
  openGalleryImage(opts: { uri: string }): Promise<{ opened: boolean }>;
}

const TimoraShare = registerPlugin<TimoraShareNativePlugin>('TimoraShare');

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not encode image'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(blob);
  });
}

function sanitizePngFileName(name: string): string {
  const base = String(name ?? '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '');
  const trimmed = (base || `timora-story-${Date.now()}`).slice(0, 64);
  return trimmed.toLowerCase().endsWith('.png') ? trimmed : `${trimmed}.png`;
}

export async function saveStoryPng(
  blob: Blob,
  fileName: string
): Promise<{ saved: boolean; uri?: string; message: string }> {
  const safeName = sanitizePngFileName(fileName);
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    try {
      const base64 = await blobToBase64(blob);
      const res = await TimoraShare.savePngToGallery({ base64, fileName: safeName });
      if (res.saved) {
        return {
          saved: true,
          uri: res.uri,
          message: `Saved to Gallery → ${res.location || 'Pictures/Timora'}`,
        };
      }
      return {
        saved: false,
        message: res.error || 'Could not save to Gallery right now.',
      };
    } catch {
      return { saved: false, message: 'Could not save image on Android.' };
    }
  }

  // Web browser download fallback
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return { saved: true, message: 'Story PNG downloaded!' };
  } catch {
    return { saved: false, message: 'Could not download PNG.' };
  }
}

export async function shareStoryPng(
  blob: Blob,
  fileName: string,
  text: string
): Promise<{ shared: boolean; message: string }> {
  const safeName = sanitizePngFileName(fileName);
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    try {
      const base64 = await blobToBase64(blob);
      const res = await TimoraShare.sharePng({ base64, fileName: safeName, text });
      if (res.shared) {
        return { shared: true, message: 'Opened share sheet with image preview!' };
      }
      return { shared: false, message: res.error || 'Could not open share sheet.' };
    } catch {
      return { shared: false, message: 'Could not share image right now.' };
    }
  }

  if (typeof navigator.share === 'function') {
    try {
      const file = new File([blob], safeName, { type: 'image/png' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'Timora Milestone', text, files: [file] });
        return { shared: true, message: 'Story card shared!' };
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { shared: false, message: 'Share cancelled.' };
      }
      // Fall through to PNG download when share fails for non-cancellation reasons
    }
  }

  const dl = await saveStoryPng(blob, safeName);
  return { shared: dl.saved, message: dl.message };
}

export async function openSavedGalleryImage(uri: string): Promise<boolean> {
  if (!uri || !uri.startsWith('content://')) return false;
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return false;
  try {
    const res = await TimoraShare.openGalleryImage({ uri });
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}
