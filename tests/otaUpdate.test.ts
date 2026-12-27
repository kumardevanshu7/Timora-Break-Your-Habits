import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isAllowedApkUrl,
  OtaUpdateController,
  parseManifestJson,
  type OtaEventPayload,
  type OtaPlatformBridge,
  type OtaVersionInfo,
} from '../src/services/otaUpdateService.ts';

function createFakeBridge(options: {
  installedCode?: number;
  installedName?: string;
  justUpdated?: { updated: boolean; versionCode?: number; versionName?: string };
  remoteInfo?: OtaVersionInfo;
  shouldFailCheck?: boolean;
  openedWeb?: boolean;
  checkGate?: Promise<void>;
}) {
  let eventCb: ((e: OtaEventPayload) => void) | null = null;
  let openSettingsCalls = 0;
  let retryInstallCalls = 0;
  let downloadCalls = 0;

  const bridge: OtaPlatformBridge = {
    async checkForUpdate() {
      if (options.checkGate) await options.checkGate;
      if (options.shouldFailCheck) throw new Error('Offline');
      if (!options.remoteInfo) throw new Error('No manifest');
      return options.remoteInfo;
    },
    async downloadAndInstall() {
      downloadCalls++;
      return { started: true, mirror: 'GitHub Raw', openedWeb: options.openedWeb };
    },
    async consumeJustUpdated() {
      return options.justUpdated ?? { updated: false };
    },
    async openInstallPermissionSettings() {
      openSettingsCalls++;
      return { opened: true };
    },
    async retryInstallPending() {
      retryInstallCalls++;
      return { started: true };
    },
    async getAppVersion() {
      return {
        versionCode: options.installedCode ?? 1,
        versionName: options.installedName ?? '2.0.0',
      };
    },
    async subscribeEvents(cb) {
      eventCb = cb;
      return () => {
        eventCb = null;
      };
    },
  };

  return {
    bridge,
    emit: (e: OtaEventPayload) => eventCb?.(e),
    getStats: () => ({ openSettingsCalls, retryInstallCalls, downloadCalls }),
  };
}

test('parseManifestJson filters strictly missed releases and sorts descending', () => {
  const parsed = parseManifestJson(
    {
      versionCode: 5,
      versionName: '2.0.4',
      apkUrl: 'https://example.com/Timora.apk',
      notes: 'Fallback note',
      updatedAt: '2026-12-22T10:00:00Z',
      releases: [
        { versionCode: 2, versionName: '2.0.1', points: ['Already installed'] },
        { versionCode: 4, versionName: '2.0.3', points: ['Missed A'] },
        { versionCode: 6, versionName: '2.0.5', points: ['Future ignored'] },
        { versionCode: 5, versionName: '2.0.4', points: ['Latest B'] },
        { versionCode: 3, versionName: '2.0.2', points: ['Missed C'] },
      ],
    },
    2,
    '2.0.1',
    'GitHub Raw'
  );

  assert.equal(parsed.hasUpdate, true);
  assert.deepEqual(
    parsed.releases.map((r) => r.versionCode),
    [5, 4, 3]
  );
  assert.equal(parsed.releases[0].points[0], 'Latest B');
});

test('parseManifestJson falls back to notes bullets when releases[] is empty', () => {
  const parsed = parseManifestJson(
    {
      versionCode: 3,
      versionName: '2.0.2',
      notes: 'Faster animations\nFixed archive icon; Smoother bar',
      releases: [],
    },
    2,
    '2.0.1',
    'jsDelivr CDN'
  );

  assert.equal(parsed.hasUpdate, true);
  assert.equal(parsed.releases.length, 1);
  assert.deepEqual(parsed.releases[0].points, [
    'Faster animations',
    'Fixed archive icon',
    'Smoother bar',
  ]);
});

test('silent check keeps dialog hidden while surfacing floating popup & update dot', async () => {
  const remoteInfo = parseManifestJson(
    {
      versionCode: 4,
      versionName: '2.0.3',
      releases: [
        { versionCode: 4, versionName: '2.0.3', points: ['New aura'] },
        { versionCode: 3, versionName: '2.0.2', points: ['Old fix'] },
      ],
    },
    2,
    '2.0.1',
    'GitHub Raw'
  );

  const fake = createFakeBridge({ installedCode: 2, installedName: '2.0.1', remoteInfo });
  const ctrl = new OtaUpdateController(fake.bridge, { isPlayBuild: false });
  await ctrl.initializeAndSilentCheck();

  const snap = ctrl.getSnapshot();
  assert.equal(snap.uiState.kind, 'hidden');
  assert.equal(snap.hasAvailableUpdate, true);
  assert.equal(snap.popupDismissed, false);

  // Dismiss popup simulates tapping "Go to Update"
  ctrl.dismissPopup();
  assert.equal(ctrl.getSnapshot().popupDismissed, true);

  // Manual open immediately displays available dialog with latest + missed updates
  await ctrl.openFromToolbar();
  assert.equal(ctrl.getSnapshot().uiState.kind, 'available');
  if (ctrl.getSnapshot().uiState.kind === 'available') {
    const info = ctrl.getSnapshot().uiState.info;
    assert.deepEqual(
      info.releases.map((r) => r.versionCode),
      [4, 3]
    );
  }
  ctrl.dispose();
});

const VALID_TEST_SHA = 'a'.repeat(64);

test('download progress, needsPermission, readyToInstall, and error events transition cleanly', async () => {
  const remoteInfo = parseManifestJson(
    { versionCode: 2, versionName: '2.0.1', notes: 'Polish', sha256: VALID_TEST_SHA },
    1,
    '2.0.0',
    'GitHub Raw'
  );
  const fake = createFakeBridge({ remoteInfo });
  const ctrl = new OtaUpdateController(fake.bridge, { isPlayBuild: false });
  await ctrl.initializeAndSilentCheck();
  await ctrl.startDownload(remoteInfo);

  fake.emit({
    type: 'progress',
    data: { mirror: 'GitHub Raw', progress: 0.5, percent: 50, downloadedMb: 10.2, totalMb: 20.4 },
  });
  assert.equal(ctrl.getSnapshot().uiState.kind, 'downloading');
  if (ctrl.getSnapshot().uiState.kind === 'downloading') {
    assert.equal(ctrl.getSnapshot().uiState.percent, 50);
  }

  fake.emit({ type: 'needs_permission' });
  assert.equal(ctrl.getSnapshot().uiState.kind, 'needsPermission');
  await ctrl.openInstallPermissionSettings();
  await ctrl.retryInstallPending();
  assert.equal(fake.getStats().openSettingsCalls, 1);
  assert.equal(fake.getStats().retryInstallCalls, 1);

  fake.emit({ type: 'ready_to_install' });
  assert.equal(ctrl.getSnapshot().uiState.kind, 'readyToInstall');

  fake.emit({ type: 'error', data: { message: 'Checksum mismatch' } });
  assert.equal(ctrl.getSnapshot().uiState.kind, 'error');
  ctrl.dispose();
});

test('one-time justUpdated celebration fires on launch after update', async () => {
  const fake = createFakeBridge({
    installedCode: 2,
    installedName: '2.0.1',
    justUpdated: { updated: true, versionCode: 2, versionName: '2.0.1' },
  });
  const ctrl = new OtaUpdateController(fake.bridge, { isPlayBuild: false });
  await ctrl.initializeAndSilentCheck();

  assert.equal(ctrl.getSnapshot().uiState.kind, 'justUpdated');
  if (ctrl.getSnapshot().uiState.kind === 'justUpdated') {
    assert.equal(ctrl.getSnapshot().uiState.versionName, '2.0.1');
  }
  ctrl.closeDialog();
  assert.equal(ctrl.getSnapshot().uiState.kind, 'hidden');
  ctrl.dispose();
});

test('isAllowedApkUrl scopes GitHub/jsDelivr strictly to Timora repo and rejects unsafe URLs', () => {
  assert.equal(
    isAllowedApkUrl('https://raw.githubusercontent.com/kumardevanshu7/Timora-Break-Your-Habits/main/public/apk/Timora.apk'),
    true
  );
  assert.equal(
    isAllowedApkUrl('https://cdn.jsdelivr.net/gh/kumardevanshu7/Timora-Break-Your-Habits@main/public/apk/Timora.apk'),
    true
  );
  assert.equal(isAllowedApkUrl('https://myapp.example.com/apk/Timora.apk', 'https://myapp.example.com'), true);
  assert.equal(isAllowedApkUrl('https://raw.githubusercontent.com/attacker/evil/main/app.apk'), false);
  assert.equal(isAllowedApkUrl('https://cdn.jsdelivr.net/gh/attacker/evil@main/app.apk'), false);
  assert.equal(isAllowedApkUrl('https://github.com/attacker/evil/releases/download/v1/app.apk'), false);
  assert.equal(isAllowedApkUrl('http://raw.githubusercontent.com/kumardevanshu7/Timora-Break-Your-Habits/main/Timora.apk'), false);
  assert.equal(isAllowedApkUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedApkUrl('https://evil.example.org/Timora.apk'), false);
});

test('parseManifestJson validates sha256 and clears untrusted apkUrl', () => {
  const validHash = 'a'.repeat(64);
  const parsed = parseManifestJson(
    {
      versionCode: 5,
      versionName: '2.0.4',
      apkUrl: 'http://evil.example.com/bad.apk',
      sha256: validHash.toUpperCase(),
    },
    4,
    '2.0.3',
    'GitHub Raw'
  );
  assert.equal(parsed.apkUrl, '');
  assert.equal(parsed.sha256, validHash);
});

test('OtaUpdateController survives StrictMode remount and still receives native events', async () => {
  const remoteInfo = parseManifestJson(
    { versionCode: 5, versionName: '2.0.4', notes: 'Remount test', sha256: VALID_TEST_SHA },
    4,
    '2.0.3',
    'GitHub Raw'
  );
  const fake = createFakeBridge({ installedCode: 4, installedName: '2.0.3', remoteInfo });
  const ctrl = new OtaUpdateController(fake.bridge, { isPlayBuild: false });
  let notifications = 0;
  const unsub = ctrl.subscribe(() => {
    notifications++;
  });

  // Simulate React StrictMode mount -> unmount -> remount
  await ctrl.initializeAndSilentCheck();
  ctrl.dispose();
  await ctrl.initializeAndSilentCheck();
  await ctrl.startDownload(remoteInfo);
  fake.emit({
    type: 'progress',
    data: { mirror: 'GitHub Raw', progress: 0.75, percent: 75, downloadedMb: 15, totalMb: 20 },
  });

  assert.ok(notifications >= 3);
  assert.equal(ctrl.getSnapshot().uiState.kind, 'downloading');
  if (ctrl.getSnapshot().uiState.kind === 'downloading') {
    assert.equal(ctrl.getSnapshot().uiState.percent, 75);
  }
  await ctrl.cancelDownload();
  assert.equal(ctrl.getSnapshot().uiState.kind, 'hidden');
  unsub();
  ctrl.dispose();
});

test('silent background check never closes an open dialog and web download closes cleanly', async () => {
  let releaseCheck!: () => void;
  const checkGate = new Promise<void>((res) => {
    releaseCheck = res;
  });
  const remoteInfo = parseManifestJson(
    { versionCode: 6, versionName: '2.0.5', notes: 'No clobber', sha256: VALID_TEST_SHA },
    5,
    '2.0.4',
    'GitHub Raw'
  );
  const fake = createFakeBridge({
    installedCode: 5,
    installedName: '2.0.4',
    remoteInfo,
    openedWeb: true,
    checkGate,
  });
  const ctrl = new OtaUpdateController(fake.bridge, { isPlayBuild: false });

  const silentPromise = ctrl.initializeAndSilentCheck();
  // User starts web download while silent check is still in flight -> closes cleanly (not stuck at 0%)
  await ctrl.startDownload(remoteInfo);
  assert.equal(ctrl.getSnapshot().uiState.kind, 'hidden');

  // Re-open dialog manually on the SAME controller right before silent check resolves
  releaseCheck();
  await silentPromise;
  assert.equal(ctrl.getSnapshot().hasAvailableUpdate, true);

  // Now test silent check failing while an open dialog is visible on the SAME controller
  let releaseFailCheck!: () => void;
  const failGate = new Promise<void>((res) => {
    releaseFailCheck = res;
  });
  const fakeFail = createFakeBridge({
    installedCode: 5,
    installedName: '2.0.4',
    shouldFailCheck: true,
    checkGate: failGate,
  });
  const ctrl2 = new OtaUpdateController(fakeFail.bridge, { isPlayBuild: false });
  const bgFail = ctrl2.initializeAndSilentCheck();
  const manualFail = ctrl2.checkManually();
  releaseFailCheck();
  await Promise.all([bgFail, manualFail]);
  // Silent check failure must NOT wipe the open manual dialog
  assert.equal(ctrl2.getSnapshot().uiState.kind, 'error');
  ctrl.dispose();
  ctrl2.dispose();
});

test('startDownload blocks missing sha256 and guards concurrent duplicate downloads', async () => {
  const missingSha = parseManifestJson(
    { versionCode: 6, versionName: '2.0.5', notes: 'No checksum' },
    5,
    '2.0.4',
    'GitHub Raw'
  );
  const fake1 = createFakeBridge({ remoteInfo: missingSha });
  const ctrl1 = new OtaUpdateController(fake1.bridge, { isPlayBuild: false });
  await ctrl1.startDownload(missingSha);
  assert.equal(ctrl1.getSnapshot().uiState.kind, 'error');
  assert.equal(fake1.getStats().downloadCalls, 0);
  ctrl1.dispose();

  const valid = parseManifestJson(
    { versionCode: 6, versionName: '2.0.5', notes: 'Valid', sha256: VALID_TEST_SHA },
    5,
    '2.0.4',
    'GitHub Raw'
  );
  const fake2 = createFakeBridge({ remoteInfo: valid });
  const ctrl2 = new OtaUpdateController(fake2.bridge, { isPlayBuild: false });
  await ctrl2.startDownload(valid);
  await ctrl2.startDownload(valid); // concurrent tap while downloading -> ignored!
  assert.equal(fake2.getStats().downloadCalls, 1);
  ctrl2.dispose();
});

test('Play Store build blocks OTA controller methods and cancelDownload ignores late progress', async () => {
  const valid = parseManifestJson(
    { versionCode: 6, versionName: '2.0.5', notes: 'Sideload only', sha256: VALID_TEST_SHA },
    5,
    '2.0.4',
    'GitHub Raw'
  );
  let checkCalls = 0;
  let subscribeCalls = 0;
  const fakePlay = createFakeBridge({ installedCode: 5, installedName: '2.0.4', remoteInfo: valid });
  const wrappedBridge: OtaPlatformBridge = {
    ...fakePlay.bridge,
    async checkForUpdate(args) {
      checkCalls++;
      return fakePlay.bridge.checkForUpdate(args);
    },
    async subscribeEvents(cb) {
      subscribeCalls++;
      return fakePlay.bridge.subscribeEvents(cb);
    },
  };
  const playCtrl = new OtaUpdateController(wrappedBridge, { isPlayBuild: true });
  await playCtrl.initializeAndSilentCheck();
  await playCtrl.openFromToolbar();
  await playCtrl.checkManually();
  await playCtrl.startDownload(valid);
  assert.equal(checkCalls, 0);
  assert.equal(subscribeCalls, 0);
  assert.equal(fakePlay.getStats().downloadCalls, 0);
  assert.equal(playCtrl.getSnapshot().uiState.kind, 'hidden');
  playCtrl.dispose();

  // #5 Late progress event after cancelDownload must NOT reopen downloading dialog
  const fakeSide = createFakeBridge({ installedCode: 5, installedName: '2.0.4', remoteInfo: valid });
  const sideCtrl = new OtaUpdateController(fakeSide.bridge, { isPlayBuild: false });
  await sideCtrl.initializeAndSilentCheck();
  await sideCtrl.startDownload(valid);
  await sideCtrl.cancelDownload();
  assert.equal(sideCtrl.getSnapshot().uiState.kind, 'hidden');
  fakeSide.emit({
    type: 'progress',
    data: { mirror: 'GitHub Raw', progress: 0.8, percent: 80, downloadedMb: 16, totalMb: 20 },
  });
  assert.equal(sideCtrl.getSnapshot().uiState.kind, 'hidden');

  // Starting a brand-new download re-enables progress events cleanly
  await sideCtrl.startDownload(valid);
  fakeSide.emit({
    type: 'progress',
    data: { mirror: 'GitHub Raw', progress: 0.2, percent: 20, downloadedMb: 4, totalMb: 20 },
  });
  assert.equal(sideCtrl.getSnapshot().uiState.kind, 'downloading');
  sideCtrl.dispose();
});
