import { Capacitor, registerPlugin } from '@capacitor/core';
import { OTA_CONFIG } from '../config/otaConfig';

const APP_LOCK_STORAGE_KEY = 'timora-app-lock-v1';
const APP_LOCK_ATTEMPTS_KEY = 'timora-app-lock-attempts-v1';
export const PBKDF2_ITERATIONS = 210_000;
export const CURRENT_PIN_KDF = 'pbkdf2-sha256-210k' as const;

interface TimoraBiometricNativePlugin {
  isAvailable(): Promise<{ available: boolean; reason?: string }>;
  authenticate(opts: { title: string; subtitle?: string }): Promise<{
    success: boolean;
    error?: string;
  }>;
  setScreenSecure(opts: { secure: boolean }): Promise<{ secure: boolean }>;
}

const NativeBiometric = registerPlugin<TimoraBiometricNativePlugin>('TimoraBiometric');

export interface AppLockConfig {
  enabled: boolean;
  biometricEnabled: boolean;
  pinHash: string;
  pinSalt: string;
  /** Key derivation format (`pbkdf2-sha256-210k` or legacy salted SHA-256). */
  kdf?: typeof CURRENT_PIN_KDF | 'legacy-sha256';
  configuredVersionCode?: number;
}

export interface PinLockoutState {
  failedAttempts: number;
  lockedUntilMs: number;
}

export const DEFAULT_LOCK_CONFIG: AppLockConfig = {
  enabled: false,
  biometricEnabled: false,
  pinHash: '',
  pinSalt: '',
  kdf: CURRENT_PIN_KDF,
  configuredVersionCode: 0,
};

/**
 * App Lock now persists securely across app updates (per SEC-02 fix & owner approval).
 * Exported as false-returning helper for backward compatibility with existing callers/tests.
 */
export function shouldResetLockForVersion(
  _parsed: Partial<AppLockConfig>,
  _currentVersionCode: number
): boolean {
  return false;
}

export function readAppLockConfig(): AppLockConfig {
  try {
    const raw = localStorage.getItem(APP_LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppLockConfig>;
    return {
      enabled: Boolean(parsed.enabled && parsed.pinHash && parsed.pinSalt),
      biometricEnabled: Boolean(parsed.biometricEnabled),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
      pinSalt: typeof parsed.pinSalt === 'string' ? parsed.pinSalt : '',
      kdf: parsed.kdf === CURRENT_PIN_KDF ? CURRENT_PIN_KDF : 'legacy-sha256',
      configuredVersionCode: Number(parsed.configuredVersionCode ?? OTA_CONFIG.currentVersionCode),
    };
  } catch {
    return DEFAULT_LOCK_CONFIG;
  }
}

export function saveAppLockConfig(cfg: AppLockConfig): boolean {
  try {
    const stamped: AppLockConfig = {
      ...cfg,
      kdf: cfg.kdf ?? CURRENT_PIN_KDF,
      configuredVersionCode: cfg.enabled ? OTA_CONFIG.currentVersionCode : 0,
    };
    localStorage.setItem(APP_LOCK_STORAGE_KEY, JSON.stringify(stamped));
    return true;
  } catch {
    return false;
  }
}

export function clearAppLockConfig(): void {
  try {
    localStorage.removeItem(APP_LOCK_STORAGE_KEY);
    resetPinFailures();
  } catch {
    // ignore
  }
}

/** Sync Android `FLAG_SECURE` so Recents thumbnails hide private habits while App Lock is ON. */
export async function syncScreenSecure(secure: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await NativeBiometric.setScreenSecure({ secure });
  } catch {
    // ignore on unsupported WebView/plugin versions
  }
}

/* ================= Progressive PIN Brute-Force Lockout ================= */

export function getPinLockoutDurationMs(failedAttempts: number): number {
  if (failedAttempts >= 15) return 15 * 60 * 1000;
  if (failedAttempts >= 10) return 5 * 60 * 1000;
  if (failedAttempts >= 5) return 30 * 1000;
  return 0;
}

export function readPinLockoutState(): PinLockoutState {
  try {
    const raw = localStorage.getItem(APP_LOCK_ATTEMPTS_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw) as Partial<PinLockoutState>;
    const failedAttempts =
      Number.isFinite(parsed.failedAttempts) && (parsed.failedAttempts ?? 0) > 0
        ? Math.floor(parsed.failedAttempts as number)
        : 0;
    const lockedUntilMs =
      Number.isFinite(parsed.lockedUntilMs) && (parsed.lockedUntilMs ?? 0) > 0
        ? Math.floor(parsed.lockedUntilMs as number)
        : 0;
    return { failedAttempts, lockedUntilMs };
  } catch {
    return { failedAttempts: 0, lockedUntilMs: 0 };
  }
}

export function getPinLockoutUntilMs(): number {
  return readPinLockoutState().lockedUntilMs;
}

/** Records a failed PIN attempt persistently and returns the lockout expiry timestamp (0 if none). */
export function recordPinFailure(nowMs = Date.now()): number {
  const prev = readPinLockoutState();
  const nextCount = prev.failedAttempts + 1;
  const durationMs = getPinLockoutDurationMs(nextCount);
  const lockedUntilMs = durationMs > 0 ? nowMs + durationMs : 0;
  try {
    localStorage.setItem(
      APP_LOCK_ATTEMPTS_KEY,
      JSON.stringify({ failedAttempts: nextCount, lockedUntilMs })
    );
  } catch {
    // ignore
  }
  return lockedUntilMs;
}

export function resetPinFailures(): void {
  try {
    localStorage.removeItem(APP_LOCK_ATTEMPTS_KEY);
  } catch {
    // ignore
  }
}

/* ================= Cryptographic PIN Hashing (PBKDF2) ================= */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function randomSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }
  throw new Error('Secure random generator unavailable on this device.');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Legacy single-round SHA-256 verification helper (used strictly to migrate existing users seamlessly). */
async function hashPinLegacySha256(pin: string, salt: string): Promise<string> {
  const input = `timora-lock:${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  return '';
}

/** Hardened PBKDF2-HMAC-SHA256 (210,000 iterations, 16-byte random salt, 256-bit key). */
export async function hashPinWithSalt(
  pin: string,
  salt: string,
  iterations = PBKDF2_ITERATIONS
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto is unavailable on this device.');
  }
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(`timora-lock-v2:${pin}`),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(salt);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes as unknown as BufferSource,
      iterations,
    },
    baseKey,
    256
  );
  return bytesToHex(new Uint8Array(bits));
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
    kdf: CURRENT_PIN_KDF,
    configuredVersionCode: OTA_CONFIG.currentVersionCode,
  };
}

export async function verifyPin(pin: string, cfg: AppLockConfig): Promise<boolean> {
  if (!cfg.pinHash || !cfg.pinSalt) return false;
  try {
    if (cfg.kdf === CURRENT_PIN_KDF) {
      const candidate = await hashPinWithSalt(pin, cfg.pinSalt);
      return timingSafeEqualHex(candidate, cfg.pinHash);
    }
    const legacy = await hashPinLegacySha256(pin, cfg.pinSalt);
    if (!legacy) return false;
    return timingSafeEqualHex(legacy, cfg.pinHash);
  } catch {
    return false;
  }
}

/** Upgrades a legacy single-SHA-256 App Lock record to PBKDF2 seamlessly after valid unlock. */
export async function upgradeAppLockConfigIfLegacy(
  pin: string,
  cfg: AppLockConfig
): Promise<AppLockConfig> {
  if (!cfg.enabled || cfg.kdf === CURRENT_PIN_KDF) return cfg;
  const upgraded = await createAppLockConfig(pin, cfg.biometricEnabled);
  saveAppLockConfig(upgraded);
  return upgraded;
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
