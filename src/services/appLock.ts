import { Capacitor, registerPlugin } from '@capacitor/core';
import { OTA_CONFIG } from '../config/otaConfig';

const APP_LOCK_STORAGE_KEY = 'timora-app-lock-v1';

interface TimoraBiometricNativePlugin {
  isAvailable(): Promise<{ available: boolean; reason?: string }>;
  authenticate(opts: { title: string; subtitle?: string }): Promise<{
    success: boolean;
    error?: string;
  }>;
}

const NativeBiometric = registerPlugin<TimoraBiometricNativePlugin>('TimoraBiometric');

export interface AppLockConfig {
  enabled: boolean;
  biometricEnabled: boolean;
  pinHash: string;
  pinSalt: string;
  /** Matches `OTA_CONFIG.currentVersionCode`; on app update, lock resets cleanly for fresh setup! */
  configuredVersionCode?: number;
}

export const DEFAULT_LOCK_CONFIG: AppLockConfig = {
  enabled: false,
  biometricEnabled: false,
  pinHash: '',
  pinSalt: '',
  configuredVersionCode: 0,
};

/**
 * Pure helper: clears lock whenever app versionCode changed (so updates force fresh lock setup
 * and never trap users behind an older build's lock state).
 */
export function shouldResetLockForVersion(
  parsed: Partial<AppLockConfig>,
  currentVersionCode: number
): boolean {
  if (!parsed.enabled) return false;
  return Number(parsed.configuredVersionCode ?? 0) !== currentVersionCode;
}

export function readAppLockConfig(): AppLockConfig {
  try {
    const raw = localStorage.getItem(APP_LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppLockConfig>;
    if (shouldResetLockForVersion(parsed, OTA_CONFIG.currentVersionCode)) {
      clearAppLockConfig();
      return DEFAULT_LOCK_CONFIG;
    }
    return {
      enabled: Boolean(parsed.enabled && parsed.pinHash && parsed.pinSalt),
      biometricEnabled: Boolean(parsed.biometricEnabled),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
      pinSalt: typeof parsed.pinSalt === 'string' ? parsed.pinSalt : '',
      configuredVersionCode: Number(parsed.configuredVersionCode ?? OTA_CONFIG.currentVersionCode),
    };
  } catch {
    return DEFAULT_LOCK_CONFIG;
  }
}

export function saveAppLockConfig(cfg: AppLockConfig): void {
  try {
    const stamped: AppLockConfig = {
      ...cfg,
      configuredVersionCode: cfg.enabled ? OTA_CONFIG.currentVersionCode : 0,
    };
    localStorage.setItem(APP_LOCK_STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // ignore storage errors
  }
}

export function clearAppLockConfig(): void {
  try {
    localStorage.removeItem(APP_LOCK_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function randomSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
}

/** Salted SHA-256 hash so raw 4-digit PIN is never stored on disk. */
export async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  const input = `timora-lock:${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export async function createAppLockConfig(
  pin: string,
  biometricEnabled: boolean
): Promise<AppLockConfig> {
  const salt = randomSalt();
  const pinHash = await hashPinWithSalt(pin, salt);
  return {
    enabled: true,
    biometricEnabled,
    pinHash,
    pinSalt: salt,
    configuredVersionCode: OTA_CONFIG.currentVersionCode,
  };
}

export async function verifyPin(pin: string, cfg: AppLockConfig): Promise<boolean> {
  if (!cfg.pinHash || !cfg.pinSalt) return false;
  const candidate = await hashPinWithSalt(pin, cfg.pinSalt);
  return candidate === cfg.pinHash;
}

export async function checkBiometricAvailable(): Promise<{
  available: boolean;
  reason?: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { available: false, reason: 'Available on Android app (use 4-digit PIN on web)' };
  }
  try {
    return await NativeBiometric.isAvailable();
  } catch {
    return { available: false, reason: 'Biometric hardware unavailable on this device' };
  }
}

export async function promptBiometricUnlock(): Promise<{
  success: boolean;
  error?: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { success: false, error: 'Use your 4-digit PIN' };
  }
  try {
    return await NativeBiometric.authenticate({
      title: 'Unlock Timora',
      subtitle: 'Use fingerprint or face to open your private habits',
    });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Biometric check cancelled',
    };
  }
}
