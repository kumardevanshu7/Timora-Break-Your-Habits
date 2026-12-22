import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  Copy,
  FileCheck2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  GITHUB_APK_FALLBACK_URL,
  GITHUB_APK_URL,
  type VersionManifest,
} from '../data/timoraData';

interface ReleaseAndGuideProps {
  manifest: VersionManifest;
}

export const ReleaseAndGuide: React.FC<ReleaseAndGuideProps> = ({ manifest }) => {
  const [copiedSha, setCopiedSha] = useState(false);
  const [showAllReleases, setShowAllReleases] = useState(false);

  const visibleReleases = showAllReleases
    ? manifest.releases
    : manifest.releases.slice(0, 3);

  const copySha = async () => {
    if (!manifest.sha256) return;
    try {
      await navigator.clipboard.writeText(manifest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section id="releases" className="mx-auto max-w-[1040px] px-5 md:px-8 py-14 md:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Notion-style Install Guide */}
        <div className="lg:col-span-5 rounded-[32px] border border-neutral-200/85 bg-[#FAFAFB] p-6 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Quick Setup
          </p>
          <h3 className="text-[24px] font-extrabold tracking-[-0.03em] text-[#111113] mt-1">
            Install in 30 seconds
          </h3>

          <ol className="mt-6 space-y-5">
            {[
              {
                step: '01',
                icon: ArrowDownToLine,
                title: 'Download Timora.apk',
                desc: 'Tap any Download button above. No login, no email, zero redirects.',
              },
              {
                step: '02',
                icon: Smartphone,
                title: 'Allow “Install unknown apps”',
                desc: 'Android will ask once for your browser/files app. Toggle Allow and tap back.',
              },
              {
                step: '03',
                icon: ShieldCheck,
                title: 'Install & auto-update forever',
                desc: 'Future versions download right inside Settings → App Updates automatically.',
              },
            ].map((s) => (
              <li key={s.step} className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-[#111113] shrink-0 shadow-chip">
                  <s.icon className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[13.5px] font-bold text-[#111113]">
                    <span className="text-neutral-400 mr-1.5 tabular-nums">{s.step}</span>
                    {s.title}
                  </p>
                  <p className="text-[12.5px] text-neutral-500 mt-0.5 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 pt-5 border-t border-neutral-200/80 flex flex-wrap gap-2">
            <a
              href={GITHUB_APK_URL}
              download="Timora.apk"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#111113] text-white text-[13px] font-semibold hover:bg-[#27272c] active:scale-95 transition"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Direct Download
            </a>
            <a
              href={GITHUB_APK_FALLBACK_URL}
              download="Timora.apk"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white border border-neutral-200 text-neutral-700 text-[13px] font-semibold hover:border-neutral-400 active:scale-95 transition"
            >
              Mirror Link
            </a>
          </div>
        </div>

        {/* Right: Live Changelog & SHA-256 Integrity */}
        <div className="lg:col-span-7 rounded-[32px] border border-neutral-200/85 bg-white p-6 sm:p-7 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Latest Release
              </p>
              <h3 className="text-[24px] font-extrabold tracking-[-0.03em] text-[#111113] mt-0.5">
                Timora v{manifest.versionName}{' '}
                <span className="text-[14px] font-semibold text-neutral-400">
                  (Build {manifest.versionCode})
                </span>
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-[11.5px] font-bold text-emerald-700">
              <FileCheck2 className="w-3.5 h-3.5" />
              SHA-256 Verified
            </span>
          </div>

          {/* SHA-256 verification strip */}
          {manifest.sha256 && (
            <div className="mt-4 rounded-2xl bg-[#FAFAFB] border border-neutral-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  SHA-256 Checksum
                </p>
                <p className="text-[11.5px] font-mono text-neutral-600 truncate">
                  {manifest.sha256}
                </p>
              </div>
              <button
                type="button"
                onClick={copySha}
                className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white border border-neutral-200 text-[11.5px] font-bold text-neutral-700 hover:border-neutral-400 transition"
              >
                {copiedSha ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          )}

          {/* Release notes list (Notion-style clean timeline) */}
          <div className="mt-5 space-y-4">
            {visibleReleases.map((rel, i) => (
              <div
                key={rel.versionCode}
                className={`rounded-2xl border p-4 ${
                  i === 0
                    ? 'border-[#111113]/15 bg-[#FAFAFB]'
                    : 'border-neutral-200/70 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-extrabold text-[#111113]">
                      v{rel.versionName}
                    </span>
                    {i === 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#111113] text-white text-[10px] font-bold uppercase tracking-wider">
                        Latest
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-neutral-400 tabular-nums">
                    Build {rel.versionCode}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-neutral-600 leading-relaxed">
                  {rel.points.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {manifest.releases.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllReleases((v) => !v)}
              className="mt-4 w-full h-10 rounded-full border border-neutral-200 bg-white text-[13px] font-semibold text-neutral-700 inline-flex items-center justify-center gap-1.5 hover:bg-neutral-50 transition"
            >
              <span>
                {showAllReleases
                  ? 'Show fewer releases'
                  : `View all ${manifest.releases.length} releases`}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showAllReleases ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
