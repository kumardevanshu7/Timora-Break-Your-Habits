import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { IS_PLAY_BUILD } from '../config/legal';
import { OTA_CONFIG } from '../config/otaConfig';

export interface OtaReleaseEntry {
  versionCode: number;
  versionName: string;
  updatedAt: string;
  points: string[];
}

export interface OtaVersionInfo {
  installedVersionCode: number;
  installedVersionName: string;
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256?: string;
  notes: string;
  updatedAt: string;
  mirror: string;
  hasUpdate: boolean;
  releases: OtaReleaseEntry[];
}

export interface OtaProgressEvent {
  mirror: string;
  progress: number;
  percent: number;
  downloadedMb: number;
  totalMb: number;
}

export interface OtaJustUpdatedResult {
  updated: boolean;
  previousVersionCode?: number;
  versionCode?: number;
  versionName?: string;
}

export type OtaEventPayload =
  | { type: 'progress'; data: OtaProgressEvent }
  | { type: 'needs_permission' }
  | { type: 'ready_to_install' }
  | { type: 'error'; data: { message: string } };

export type OtaUiState =
  | { kind: 'hidden' }
  | { kind: 'checking'; message: string }
  | { kind: 'upToDate'; info: OtaVersionInfo }
  | { kind: 'available'; info: OtaVersionInfo }
  | {
      kind: 'downloading';
      info: OtaVersionInfo;
      progress: number;
      percent: number;
      downloadedMb: number;
      totalMb: number;
      mirror: string;
    }
  | { kind: 'needsPermission'; info: OtaVersionInfo }
  | { kind: 'readyToInstall'; info: OtaVersionInfo }
  | { kind: 'justUpdated'; versionCode: number; versionName: string }
  | { kind: 'error'; message: string; lastInfo: OtaVersionInfo | null };

export interface OtaControllerSnapshot {
  uiState: OtaUiState;
  availableUpdate: OtaVersionInfo | null;
  hasAvailableUpdate: boolean;
  popupDismissed: boolean;
  installedVersionCode: number;
  installedVersionName: string;
}

export interface OtaPlatformBridge {
  checkForUpdate(args: {
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<OtaVersionInfo>;
  downloadAndInstall(args: {
    infoMap: OtaVersionInfo;
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<{ started?: boolean; mirror?: string; archiveVersionCode?: number; openedWeb?: boolean }>;
  cancelDownload?(): Promise<void>;
  consumeJustUpdated(): Promise<OtaJustUpdatedResult>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  retryInstallPending(): Promise<{ started: boolean }>;
  getAppVersion(): Promise<{ versionCode: number; versionName: string }>;
  subscribeEvents(listener: (event: OtaEventPayload) => void): Promise<() => void>;
}

const SHA256_RE = /^[a-f0-9]{64}$/i;

/**
 * Validates that an update APK URL uses HTTPS and belongs to an explicitly
 * allowlisted host (prevents open redirects or javascript:/http: schemes).
 */
export function isAllowedApkUrl(rawUrl: string, liveSiteBaseUrl = ''): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  const safeRepo = OTA_CONFIG.githubRepo.trim().toLowerCase().replace(/^\/+|\/+$/g, '');

  if (safeRepo && (host === 'github.com' || host === 'raw.githubusercontent.com')) {
    return path.startsWith(`/${safeRepo}/`);
  }
  if (safeRepo && host === 'cdn.jsdelivr.net') {
    return path.startsWith(`/gh/${safeRepo}@`);
  }
  if (safeRepo && host === 'api.github.com') {
    return path.startsWith(`/repos/${safeRepo}/contents/`);
  }

  if (liveSiteBaseUrl.trim()) {
    try {
      const liveUrl = new URL(liveSiteBaseUrl.trim());
      if (liveUrl.protocol === 'https:' && host === liveUrl.hostname.toLowerCase()) {
        return true;
      }
    } catch {
      // ignore invalid liveSiteBaseUrl
    }
  }
  return false;
}

/**
 * Pure manifest parser & missed-release filter (shared across web fallback & tests).
 */
export function parseManifestJson(
  raw: Record<string, unknown>,
  installedVersionCode: number,
  installedVersionName: string,
  mirror: string,
  liveSiteBaseUrl: string = OTA_CONFIG.liveSiteBaseUrl
): OtaVersionInfo {
  const versionCode = Number(raw.versionCode ?? 0);
  const versionName = String(raw.versionName ?? installedVersionName);
  const rawApkUrl = String(raw.apkUrl ?? '').trim();
  const apkUrl =
    rawApkUrl && isAllowedApkUrl(rawApkUrl, liveSiteBaseUrl) ? rawApkUrl : '';
  const rawSha = typeof raw.sha256 === 'string' ? raw.sha256.trim().toLowerCase() : '';
  const sha256 = SHA256_RE.test(rawSha) ? rawSha : undefined;
  const notes = String(raw.notes ?? '');
  const updatedAt = String(raw.updatedAt ?? '');
  const hasUpdate = Number.isFinite(versionCode) && versionCode > installedVersionCode;

  const rawReleases = Array.isArray(raw.releases) ? raw.releases : [];
  const filtered: OtaReleaseEntry[] = [];

  for (const item of rawReleases) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rc = Number(obj.versionCode ?? 0);
    if (rc > installedVersionCode && rc <= versionCode) {
      const pts = Array.isArray(obj.points)
        ? obj.points.map((p) => String(p).trim()).filter(Boolean)
        : [];
      filtered.push({
        versionCode: rc,
        versionName: String(obj.versionName ?? versionName),
        updatedAt: String(obj.updatedAt ?? updatedAt),
        points: pts,
      });
    }
  }

  filtered.sort((a, b) => b.versionCode - a.versionCode);

  if (filtered.length === 0 && hasUpdate && notes.trim().length > 0) {
    const splitPoints = notes
      .split(/[\r\n•;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    filtered.push({
      versionCode,
      versionName,
      updatedAt,
      points: splitPoints.length > 0 ? splitPoints : [notes.trim()],
    });
  }

  return {
    installedVersionCode,
    installedVersionName,
    versionCode,
    versionName,
    apkUrl,
    sha256,
    notes,
    updatedAt,
    mirror,
    hasUpdate,
    releases: filtered,
  };
}

interface NativeOtaPlugin {
  checkForUpdate(args: {
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<OtaVersionInfo>;
  downloadAndInstall(args: {
    infoMap: OtaVersionInfo;
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<{ started?: boolean; mirror?: string; archiveVersionCode?: number; openedWeb?: boolean }>;
  cancelDownload(): Promise<{ cancelled: boolean }>;
  consumeJustUpdated(): Promise<OtaJustUpdatedResult>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  retryInstallPending(): Promise<{ started: boolean }>;
  getAppVersion(): Promise<{ versionCode: number; versionName: string }>;
  addListener(
    eventName: 'otaEvent',
    cb: (payload: OtaEventPayload) => void
  ): Promise<PluginListenerHandle>;
}

const NativeOta = registerPlugin<NativeOtaPlugin>('OtaUpdate');

const FETCH_TIMEOUT_MS = 10_000;

/**
 * Production Capacitor Android bridge (with graceful web-preview fallback).
 */
export class CapacitorOtaBridge implements OtaPlatformBridge {
  private isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  async checkForUpdate(args: {
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<OtaVersionInfo> {
    if (IS_PLAY_BUILD) {
      throw new Error('Updates are managed through Google Play.');
    }
    if (this.isNativeAndroid) {
      return NativeOta.checkForUpdate(args);
    }

    const cb = Date.now();
    const candidates: Array<{ name: string; url: string }> = [];
    const base = args.liveSiteBaseUrl.trim().replace(/\/+$/, '');
    const repo = args.githubRepo.trim().replace(/^\/+|\/+$/g, '');
    if (base && isAllowedApkUrl(`${base}/apk/version.json`, args.liveSiteBaseUrl)) {
      candidates.push({ name: 'Live Site', url: `${base}/apk/version.json?cb=${cb}` });
    }
    if (repo) {
      candidates.push({
        name: 'GitHub Raw',
        url: `https://raw.githubusercontent.com/${repo}/main/public/apk/version.json?cb=${cb}`,
      });
      candidates.push({
        name: 'jsDelivr CDN',
        url: `https://cdn.jsdelivr.net/gh/${repo}@main/public/apk/version.json?cb=${cb}`,
      });
    }

    let lastErr = 'Could not check for updates right now. Please try again later.';
    for (const c of candidates) {
      const controller = new AbortController();
      const timeoutId = globalThis.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(c.url, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) {
          lastErr = 'Could not reach updates right now. Please try again in a moment.';
          continue;
        }
        const ct = res.headers.get('content-type') ?? '';
        if (ct.toLowerCase().includes('text/html')) {
          lastErr = 'Could not load update details right now. Please try again later.';
          continue;
        }
        const json = (await res.json()) as Record<string, unknown>;
        return parseManifestJson(
          json,
          OTA_CONFIG.currentVersionCode,
          OTA_CONFIG.currentVersionName,
          c.name,
          args.liveSiteBaseUrl
        );
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') {
          lastErr = 'Connection timed out. Please check your internet and try again.';
        } else {
          lastErr = 'Please check your internet connection and try again.';
        }
      } finally {
        globalThis.clearTimeout(timeoutId);
      }
    }
    throw new Error(lastErr);
  }

  async downloadAndInstall(args: {
    infoMap: OtaVersionInfo;
    githubRepo: string;
    liveSiteBaseUrl: string;
  }) {
    if (IS_PLAY_BUILD) {
      throw new Error('Direct downloads are disabled in Play Store builds.');
    }
    if (this.isNativeAndroid) {
      return NativeOta.downloadAndInstall(args);
    }
    if (!args.infoMap.apkUrl) {
      throw new Error('Update download link is unavailable right now.');
    }
    if (!isAllowedApkUrl(args.infoMap.apkUrl, args.liveSiteBaseUrl)) {
      throw new Error('This update link could not be verified safely.');
    }
    window.open(args.infoMap.apkUrl, '_blank', 'noopener,noreferrer');
    return { started: true, mirror: args.infoMap.mirror, openedWeb: true };
  }

  async cancelDownload(): Promise<void> {
    if (this.isNativeAndroid) {
      await NativeOta.cancelDownload().catch(() => {});
    }
  }

  async consumeJustUpdated(): Promise<OtaJustUpdatedResult> {
    if (this.isNativeAndroid) {
      return NativeOta.consumeJustUpdated();
    }
    return { updated: false };
  }

  async openInstallPermissionSettings(): Promise<{ opened: boolean }> {
    if (this.isNativeAndroid) {
      return NativeOta.openInstallPermissionSettings();
    }
    return { opened: false };
  }

  async retryInstallPending(): Promise<{ started: boolean }> {
    if (this.isNativeAndroid) {
      return NativeOta.retryInstallPending();
    }
    return { started: false };
  }

  async getAppVersion(): Promise<{ versionCode: number; versionName: string }> {
    if (this.isNativeAndroid) {
      return NativeOta.getAppVersion();
    }
    return {
      versionCode: OTA_CONFIG.currentVersionCode,
      versionName: OTA_CONFIG.currentVersionName,
    };
  }

  async subscribeEvents(listener: (event: OtaEventPayload) => void): Promise<() => void> {
    if (IS_PLAY_BUILD || !this.isNativeAndroid) {
      return () => {};
    }
    const handle = await NativeOta.addListener('otaEvent', listener);
    return () => {
      handle.remove().catch(() => {});
    };
  }
}

export class OtaUpdateController {
  private readonly bridge: OtaPlatformBridge;
  private readonly githubRepo: string;
  private readonly liveSiteBaseUrl: string;
  private readonly isPlayBuild: boolean;
  private listeners = new Set<() => void>();
  private unsubscribeEvents: (() => void) | null = null;
  private subscribingPromise: Promise<void> | null = null;
  private initialized = false;
  private versionLoaded = false;
  private activeInfo: OtaVersionInfo | null = null;
  private cancelled = false;

  private snapshot: OtaControllerSnapshot = {
    uiState: { kind: 'hidden' },
    availableUpdate: null,
    hasAvailableUpdate: false,
    popupDismissed: false,
    installedVersionCode: OTA_CONFIG.currentVersionCode,
    installedVersionName: OTA_CONFIG.currentVersionName,
  };

  constructor(
    bridge: OtaPlatformBridge,
    options?: { githubRepo?: string; liveSiteBaseUrl?: string; isPlayBuild?: boolean }
  ) {
    this.bridge = bridge;
    this.githubRepo = options?.githubRepo ?? OTA_CONFIG.githubRepo;
    this.liveSiteBaseUrl = options?.liveSiteBaseUrl ?? OTA_CONFIG.liveSiteBaseUrl;
    this.isPlayBuild = options?.isPlayBuild ?? IS_PLAY_BUILD;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): OtaControllerSnapshot => this.snapshot;

  private emit(patch: Partial<OtaControllerSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const l of this.listeners) l();
  }

  private handleNativeEvent = (event: OtaEventPayload) => {
    const info = this.activeInfo ?? this.snapshot.availableUpdate;
    switch (event.type) {
      case 'progress':
        if (this.cancelled) return;
        if (info) {
          this.emit({
            uiState: {
              kind: 'downloading',
              info,
              progress: event.data.progress,
              percent: event.data.percent,
              downloadedMb: event.data.downloadedMb,
              totalMb: event.data.totalMb,
              mirror: event.data.mirror,
            },
          });
        }
        break;
      case 'needs_permission':
        if (info) {
          this.emit({ uiState: { kind: 'needsPermission', info } });
        }
        break;
      case 'ready_to_install':
        if (info) {
          this.emit({ uiState: { kind: 'readyToInstall', info } });
        }
        break;
      case 'error':
        this.emit({
          uiState: {
            kind: 'error',
            message: event.data.message || 'Update failed.',
            lastInfo: info ?? null,
          },
        });
        break;
    }
  };

  private async ensureSubscribed(): Promise<void> {
    if (this.initialized) return;
    if (this.subscribingPromise) return this.subscribingPromise;

    this.subscribingPromise = (async () => {
      const unsub = await this.bridge.subscribeEvents(this.handleNativeEvent);
      // Clean up any stale handle if re-initialized concurrently
      if (this.unsubscribeEvents) {
        this.unsubscribeEvents();
      }
      this.unsubscribeEvents = unsub;
      this.initialized = true;
    })().finally(() => {
      this.subscribingPromise = null;
    });

    return this.subscribingPromise;
  }

  async initializeAndSilentCheck(): Promise<void> {
    if (this.isPlayBuild) return;
    await this.ensureSubscribed();

    if (!this.versionLoaded) {
      try {
        const ver = await this.bridge.getAppVersion();
        this.versionLoaded = true;
        this.emit({
          installedVersionCode: ver.versionCode,
          installedVersionName: ver.versionName,
        });
      } catch {
        // Leave versionLoaded false so a future launch retries cleanly
      }
    }

    // 1. One-time "Just Updated!" celebration check
    try {
      const just = await this.bridge.consumeJustUpdated();
      if (just.updated && just.versionCode) {
        this.emit({
          uiState: {
            kind: 'justUpdated',
            versionCode: just.versionCode,
            versionName: just.versionName ?? this.snapshot.installedVersionName,
          },
        });
        return;
      }
    } catch {
      // Proceed silently to check
    }

    // 2. Silent check — NEVER clobber `uiState` in case user opened manual check or download dialog
    try {
      const info = await this.bridge.checkForUpdate({
        githubRepo: this.githubRepo,
        liveSiteBaseUrl: this.liveSiteBaseUrl,
      });
      if (info.hasUpdate) {
        this.activeInfo = info;
        this.emit({
          availableUpdate: info,
          hasAvailableUpdate: true,
          popupDismissed: false,
        });
      } else {
        this.emit({
          availableUpdate: null,
          hasAvailableUpdate: false,
        });
      }
    } catch {
      // Stay completely silent on background check failure (e.g. offline launch)
    }
  }

  async openFromToolbar(): Promise<void> {
    if (this.isPlayBuild) return;
    await this.ensureSubscribed();
    if (this.snapshot.availableUpdate?.hasUpdate) {
      this.activeInfo = this.snapshot.availableUpdate;
      this.emit({
        uiState: { kind: 'available', info: this.snapshot.availableUpdate },
      });
      return;
    }

    await this.checkManually();
  }

  async checkManually(): Promise<void> {
    if (this.isPlayBuild) return;
    await this.ensureSubscribed();
    this.emit({
      uiState: { kind: 'checking', message: 'Checking for the latest version…' },
    });
    try {
      const info = await this.bridge.checkForUpdate({
        githubRepo: this.githubRepo,
        liveSiteBaseUrl: this.liveSiteBaseUrl,
      });
      if (info.hasUpdate) {
        this.activeInfo = info;
        this.emit({
          availableUpdate: info,
          hasAvailableUpdate: true,
          uiState: { kind: 'available', info },
        });
      } else {
        this.emit({
          availableUpdate: null,
          hasAvailableUpdate: false,
          uiState: { kind: 'upToDate', info },
        });
      }
    } catch (e) {
      this.emit({
        uiState: {
          kind: 'error',
          message:
            e instanceof Error
              ? e.message
              : 'Could not check for updates. Please check your internet and try again.',
          lastInfo: this.snapshot.availableUpdate,
        },
      });
    }
  }

  async startDownload(info?: OtaVersionInfo): Promise<void> {
    if (this.isPlayBuild) return;
    if (this.snapshot.uiState.kind === 'downloading') return;
    await this.ensureSubscribed();
    const target = info ?? this.activeInfo ?? this.snapshot.availableUpdate;
    if (!target) return;
    if (!target.sha256 || !SHA256_RE.test(target.sha256)) {
      this.emit({
        uiState: {
          kind: 'error',
          message: 'This update could not be verified safely yet. Please try again later.',
          lastInfo: target,
        },
      });
      return;
    }
    this.cancelled = false;
    this.activeInfo = target;
    this.emit({
      uiState: {
        kind: 'downloading',
        info: target,
        progress: 0,
        percent: 0,
        downloadedMb: 0,
        totalMb: 0,
        mirror: target.mirror || 'GitHub Raw',
      },
    });
    try {
      const res = await this.bridge.downloadAndInstall({
        infoMap: target,
        githubRepo: this.githubRepo,
        liveSiteBaseUrl: this.liveSiteBaseUrl,
      });
      // On web preview there are no native progress events, so close cleanly instead of hanging at 0%
      if (res?.openedWeb) {
        this.emit({ uiState: { kind: 'hidden' } });
      }
    } catch (e) {
      this.emit({
        uiState: {
          kind: 'error',
          message: e instanceof Error ? e.message : 'Could not download the update. Please try again.',
          lastInfo: target,
        },
      });
    }
  }

  async cancelDownload(): Promise<void> {
    this.cancelled = true;
    try {
      await this.bridge.cancelDownload?.();
    } catch {
      // ignore cancel errors
    }
    this.emit({ uiState: { kind: 'hidden' } });
  }

  async openInstallPermissionSettings(): Promise<void> {
    try {
      const res = await this.bridge.openInstallPermissionSettings();
      if (!res.opened) {
        this.emit({
          uiState: {
            kind: 'error',
            message: 'Could not open settings. Please allow app updates for Timora in your phone Settings.',
            lastInfo: this.activeInfo ?? this.snapshot.availableUpdate,
          },
        });
      }
    } catch (e) {
      this.emit({
        uiState: {
          kind: 'error',
          message: e instanceof Error ? e.message : 'Could not open settings. Please try again.',
          lastInfo: this.activeInfo ?? this.snapshot.availableUpdate,
        },
      });
    }
  }

  async retryInstallPending(): Promise<void> {
    try {
      await this.bridge.retryInstallPending();
    } catch (e) {
      this.emit({
        uiState: {
          kind: 'error',
          message: e instanceof Error ? e.message : 'Could not start the update. Please try again.',
          lastInfo: this.activeInfo ?? this.snapshot.availableUpdate,
        },
      });
    }
  }

  dismissPopup(): void {
    this.emit({ popupDismissed: true });
  }

  closeDialog(): void {
    this.emit({ uiState: { kind: 'hidden' } });
  }

  dispose(): void {
    if (this.unsubscribeEvents) {
      this.unsubscribeEvents();
      this.unsubscribeEvents = null;
    }
    // Reset initialized so remounts (including React StrictMode) re-subscribe cleanly.
    // Do NOT clear `this.listeners` because useSyncExternalStore manages subscriptions.
    this.initialized = false;
  }
}

export const otaController = new OtaUpdateController(new CapacitorOtaBridge());
