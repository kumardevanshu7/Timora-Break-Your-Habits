import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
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
  }): Promise<{ started?: boolean; mirror?: string; archiveVersionCode?: number }>;
  consumeJustUpdated(): Promise<OtaJustUpdatedResult>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  retryInstallPending(): Promise<{ started: boolean }>;
  getAppVersion(): Promise<{ versionCode: number; versionName: string }>;
  subscribeEvents(listener: (event: OtaEventPayload) => void): Promise<() => void>;
}

/**
 * Pure manifest parser & missed-release filter (shared across web fallback & tests).
 */
export function parseManifestJson(
  raw: Record<string, unknown>,
  installedVersionCode: number,
  installedVersionName: string,
  mirror: string
): OtaVersionInfo {
  const versionCode = Number(raw.versionCode ?? 0);
  const versionName = String(raw.versionName ?? installedVersionName);
  const apkUrl = String(raw.apkUrl ?? '');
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
  }): Promise<{ started?: boolean; mirror?: string; archiveVersionCode?: number }>;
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

/**
 * Production Capacitor Android bridge (with graceful web-preview fallback).
 */
export class CapacitorOtaBridge implements OtaPlatformBridge {
  private isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  async checkForUpdate(args: {
    githubRepo: string;
    liveSiteBaseUrl: string;
  }): Promise<OtaVersionInfo> {
    if (this.isNativeAndroid) {
      return NativeOta.checkForUpdate(args);
    }

    // Lightweight web fallback against live mirrors (read-only check)
    const cb = Date.now();
    const candidates: Array<{ name: string; url: string }> = [];
    const base = args.liveSiteBaseUrl.trim().replace(/\/+$/, '');
    const repo = args.githubRepo.trim().replace(/^\/+|\/+$/g, '');
    if (base) candidates.push({ name: 'Live Site', url: `${base}/apk/version.json?cb=${cb}` });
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

    let lastErr = 'No update mirror reachable.';
    for (const c of candidates) {
      try {
        const res = await fetch(c.url, { cache: 'no-store' });
        if (!res.ok) {
          lastErr = `${c.name} returned HTTP ${res.status}`;
          continue;
        }
        const ct = res.headers.get('content-type') ?? '';
        if (ct.toLowerCase().includes('text/html')) {
          lastErr = `${c.name} returned HTML`;
          continue;
        }
        const json = (await res.json()) as Record<string, unknown>;
        return parseManifestJson(
          json,
          OTA_CONFIG.currentVersionCode,
          OTA_CONFIG.currentVersionName,
          c.name
        );
      } catch (e) {
        lastErr = e instanceof Error ? e.message : 'Network error';
      }
    }
    throw new Error(lastErr);
  }

  async downloadAndInstall(args: {
    infoMap: OtaVersionInfo;
    githubRepo: string;
    liveSiteBaseUrl: string;
  }) {
    if (this.isNativeAndroid) {
      return NativeOta.downloadAndInstall(args);
    }
    if (args.infoMap.apkUrl) {
      window.open(args.infoMap.apkUrl, '_blank', 'noopener,noreferrer');
    }
    return { started: true, mirror: args.infoMap.mirror };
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
    if (!this.isNativeAndroid) {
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
  private listeners = new Set<() => void>();
  private unsubscribeEvents: (() => void) | null = null;
  private initialized = false;
  private activeInfo: OtaVersionInfo | null = null;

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
    options?: { githubRepo?: string; liveSiteBaseUrl?: string }
  ) {
    this.bridge = bridge;
    this.githubRepo = options?.githubRepo ?? OTA_CONFIG.githubRepo;
    this.liveSiteBaseUrl = options?.liveSiteBaseUrl ?? OTA_CONFIG.liveSiteBaseUrl;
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

  async initializeAndSilentCheck(): Promise<void> {
    if (!this.initialized) {
      this.initialized = true;
      this.unsubscribeEvents = await this.bridge.subscribeEvents(this.handleNativeEvent);
      try {
        const ver = await this.bridge.getAppVersion();
        this.emit({
          installedVersionCode: ver.versionCode,
          installedVersionName: ver.versionName,
        });
      } catch {
        // Ignore version lookup failures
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
      // Proceed silently to mirror check
    }

    // 2. Silent mirror check — keep modal hidden, only expose floating popup & dot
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
          uiState: { kind: 'hidden' },
        });
      } else {
        this.emit({
          availableUpdate: null,
          hasAvailableUpdate: false,
          uiState: { kind: 'hidden' },
        });
      }
    } catch {
      // Stay completely silent on background check failure (e.g. offline launch)
      this.emit({ uiState: { kind: 'hidden' } });
    }
  }

  async openFromToolbar(): Promise<void> {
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
    this.emit({
      uiState: { kind: 'checking', message: 'Checking Timora update mirrors…' },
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
              : 'Could not reach update servers. Check your internet connection.',
          lastInfo: this.snapshot.availableUpdate,
        },
      });
    }
  }

  async startDownload(info?: OtaVersionInfo): Promise<void> {
    const target = info ?? this.activeInfo ?? this.snapshot.availableUpdate;
    if (!target) return;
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
      await this.bridge.downloadAndInstall({
        infoMap: target,
        githubRepo: this.githubRepo,
        liveSiteBaseUrl: this.liveSiteBaseUrl,
      });
    } catch (e) {
      this.emit({
        uiState: {
          kind: 'error',
          message: e instanceof Error ? e.message : 'Download failed.',
          lastInfo: target,
        },
      });
    }
  }

  async openInstallPermissionSettings(): Promise<void> {
    await this.bridge.openInstallPermissionSettings();
  }

  async retryInstallPending(): Promise<void> {
    await this.bridge.retryInstallPending();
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
    this.listeners.clear();
  }
}

export const otaController = new OtaUpdateController(new CapacitorOtaBridge());
