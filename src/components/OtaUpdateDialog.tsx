import React from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { OtaUiState, OtaVersionInfo } from '../services/otaUpdateService';
import { CloudBallMascot } from './CloudBallMascot';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticTap } from '../utils/haptics';

interface OtaUpdateDialogProps {
  uiState: OtaUiState;
  installedVersionName: string;
  onClose: () => void;
  onDownload: (info?: OtaVersionInfo) => void;
  onCancelDownload: () => void;
  onRetryCheck: () => void;
  onOpenPermissionSettings: () => void;
  onRetryInstallPending: () => void;
}

export const OtaUpdateDialog: React.FC<OtaUpdateDialogProps> = ({
  uiState,
  installedVersionName,
  onClose,
  onDownload,
  onCancelDownload,
  onRetryCheck,
  onOpenPermissionSettings,
  onRetryInstallPending,
}) => {
  const isDownloading = uiState.kind === 'downloading';
  useModalEffects(uiState.kind !== 'hidden', onClose, !isDownloading);

  if (uiState.kind === 'hidden') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="App updates"
      className="fixed inset-0 z-[80] bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-5"
      onClick={() => {
        if (!isDownloading) onClose();
      }}
    >
      <div
        className="relative w-full max-w-[360px] max-h-[85vh] overflow-hidden flex flex-col rounded-[32px] bg-[#FAF9F6] border border-neutral-200/80 shadow-2xl animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {!isDownloading && (
          <button
            type="button"
            aria-label="Close update dialog"
            onClick={() => {
              hapticTap();
              onClose();
            }}
            className="absolute top-2.5 right-2.5 z-10 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
              <X className="w-4 h-4 text-neutral-600" />
            </span>
          </button>
        )}

        <div className="overflow-y-auto no-scrollbar p-6">
          {/* CHECKING */}
          {uiState.kind === 'checking' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="empty" size={108} />
              </div>
              <h3 className="font-serif text-[25px] text-[#171717] mt-2">
                Checking updates
              </h3>
              <p className="text-[12.5px] text-neutral-500 mt-1">{uiState.message}</p>
              <div className="mt-5 space-y-2.5">
                <div className="h-3.5 rounded-full bg-neutral-200/80 animate-pulse w-4/5 mx-auto" />
                <div className="h-3.5 rounded-full bg-neutral-200/60 animate-pulse w-3/5 mx-auto" />
                <div className="h-10 rounded-2xl bg-neutral-200/50 animate-pulse w-full mt-3" />
              </div>
            </div>
          )}

          {/* UP TO DATE */}
          {uiState.kind === 'upToDate' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="proud" size={114} />
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Up to date
              </div>
              <h3 className="font-serif text-[26px] text-[#171717] mt-2.5">
                You’re on latest!
              </h3>
              <p className="text-[13px] text-neutral-500 mt-1">
                Timora <span className="font-bold text-[#171717]">v{installedVersionName}</span> is the newest release available.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold active:scale-95 transition"
              >
                Awesome
              </button>
            </div>
          )}

          {/* UPDATE AVAILABLE */}
          {uiState.kind === 'available' && (
            <div>
              <div className="flex items-center gap-3">
                <CloudBallMascot variant="cheer" size={82} />
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    Update Available
                  </span>
                  <h3 className="font-serif text-[24px] leading-tight text-[#171717] mt-1">
                    v{uiState.info.versionName}
                  </h3>
                  <p className="text-[11px] font-medium text-neutral-500">
                    Current version v{installedVersionName}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 max-h-[240px] overflow-y-auto no-scrollbar pr-0.5">
                {uiState.info.releases.map((rel, idx) => (
                  <div
                    key={rel.versionCode}
                    className={`rounded-2xl p-3 border ${
                      idx === 0
                        ? 'bg-white border-emerald-200/90 shadow-card'
                        : 'bg-neutral-50/90 border-neutral-200/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[13px] font-extrabold text-[#171717]">
                        v{rel.versionName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider ${
                          idx === 0
                            ? 'bg-emerald-500 text-white'
                            : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        {idx === 0 ? 'LATEST' : 'PREVIOUS MISSED UPDATES'}
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {rel.points.map((pt, i) => (
                        <li
                          key={i}
                          className="text-[12px] text-neutral-600 leading-snug flex items-start gap-1.5"
                        >
                          <span className="text-emerald-500 font-bold mt-0.5">•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onDownload(uiState.info);
                }}
                className="mt-5 w-full h-[52px] rounded-full bg-[#171717] text-white text-[15px] font-bold flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition"
              >
                <Download className="w-[18px] h-[18px]" />
                Download & Install
              </button>
            </div>
          )}

          {/* DOWNLOADING */}
          {uiState.kind === 'downloading' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="focused" size={108} />
              </div>
              <h3 className="font-serif text-[25px] text-[#171717] mt-2">
                Downloading v{uiState.info.versionName}
              </h3>
              <p className="text-[12px] text-neutral-500 mt-0.5">
                Downloading update securely…
              </p>

              <div className="mt-5">
                <div className="h-3.5 rounded-full bg-neutral-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5EB5FF] via-[#6EE7B7] to-[#34D399] transition-all duration-150"
                    style={{ width: `${Math.max(4, uiState.percent)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[12px] font-bold tabular-nums text-neutral-600">
                  <span>{uiState.percent}%</span>
                  <span>
                    {uiState.downloadedMb.toFixed(1)} MB
                    {uiState.totalMb > 0 ? ` / ${uiState.totalMb.toFixed(1)} MB` : ''}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onCancelDownload();
                }}
                className="mt-5 w-full h-11 rounded-full bg-white border border-neutral-200 text-neutral-700 text-[13.5px] font-bold active:scale-95 transition"
              >
                Cancel download
              </button>
            </div>
          )}

          {/* NEEDS INSTALL PERMISSION */}
          {uiState.kind === 'needsPermission' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="comfort" size={106} />
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold uppercase">
                <ShieldAlert className="w-3.5 h-3.5" />
                Permission Needed
              </div>
              <h3 className="font-serif text-[24px] text-[#171717] mt-2">
                Allow app installs
              </h3>
              <p className="text-[12.5px] text-neutral-500 mt-1.5 leading-relaxed">
                Android requires allowing “Install unknown apps” once for Timora to apply the downloaded APK update.
              </p>
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onOpenPermissionSettings();
                  }}
                  className="w-full h-12 rounded-full bg-[#171717] text-white text-[14px] font-bold flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  Allow Install
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onRetryInstallPending();
                  }}
                  className="w-full h-11 rounded-full bg-emerald-100 text-emerald-900 text-[13.5px] font-bold active:scale-95 transition"
                >
                  Install Now
                </button>
              </div>
            </div>
          )}

          {/* READY TO INSTALL */}
          {uiState.kind === 'readyToInstall' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="happy" size={110} />
              </div>
              <h3 className="font-serif text-[25px] text-[#171717] mt-2">
                Ready to install!
              </h3>
              <p className="text-[12.5px] text-neutral-500 mt-1 leading-relaxed">
                Update ready for <span className="font-semibold text-[#171717]">Timora v{uiState.info.versionName}</span>. Tap below if the installer didn’t open automatically.
              </p>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onRetryInstallPending();
                }}
                className="mt-5 w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold active:scale-95 transition"
              >
                Open Installer
              </button>
            </div>
          )}

          {/* JUST UPDATED CELEBRATION */}
          {uiState.kind === 'justUpdated' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="cheer" size={126} />
              </div>
              <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Just Updated!
              </div>
              <h3 className="font-serif text-[27px] text-[#171717] mt-2">
                Welcome to v{uiState.versionName}
              </h3>
              <p className="text-[13px] text-neutral-500 mt-1.5 leading-relaxed">
                Timora updated smoothly (build #{uiState.versionCode}). All your habits and streaks are safely preserved!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold active:scale-95 transition"
              >
                Let’s go!
              </button>
            </div>
          )}

          {/* ERROR */}
          {uiState.kind === 'error' && (
            <div className="text-center py-2">
              <div className="flex justify-center">
                <CloudBallMascot variant="comfort" size={106} />
              </div>
              <h3 className="font-serif text-[24px] text-[#171717] mt-2">
                Update check paused
              </h3>
              <p className="text-[12.5px] text-neutral-500 mt-1.5 leading-relaxed">
                {uiState.message}
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-11 rounded-full bg-white border border-neutral-200 text-[13.5px] font-bold text-neutral-700"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    if (uiState.lastInfo?.hasUpdate) {
                      onDownload(uiState.lastInfo);
                    } else {
                      onRetryCheck();
                    }
                  }}
                  className="flex-1 h-11 rounded-full bg-[#171717] text-white text-[13.5px] font-bold flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
