import React, { useState } from 'react';
import { ArrowDownToLine, Check, ChevronDown, Copy } from 'lucide-react';
import {
  ADS_FREE_UNTIL_ISO,
  GITHUB_APK_FALLBACK_URL,
  GITHUB_APK_URL,
  type VersionManifest,
} from '../data/timoraData';
import { useReveal } from '../hooks/useReveal';

interface ReleaseAndGuideProps {
  manifest: VersionManifest;
}

export const ReleaseAndGuide: React.FC<ReleaseAndGuideProps> = ({ manifest }) => {
  const [copiedSha, setCopiedSha] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const promiseReveal = useReveal();
  const guideReveal = useReveal();
  const logReveal = useReveal(0.1);

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(ADS_FREE_UNTIL_ISO).getTime() - Date.now()) / (24 * 3600 * 1000))
  );

  const visibleReleases = showAll ? manifest.releases : manifest.releases.slice(0, 3);

  const copySha = async () => {
    if (!manifest.sha256) return;
    try {
      await navigator.clipboard.writeText(manifest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section id="releases" className="bg-white overflow-x-clip">
      {/* Crisp editorial Lifetime Free promise band */}
      <div className="mx-auto max-w-[1160px] px-5 md:px-8 py-16 md:py-20 border-b border-neutral-200/80">
        <div
          ref={promiseReveal.ref}
          className={`reveal ${promiseReveal.visible ? 'is-visible' : ''} grid grid-cols-1 md:grid-cols-12 gap-8 items-center`}
        >
          <div className="md:col-span-8">
            <h2 className="text-[28px] sm:text-[42px] font-extrabold tracking-[-0.04em] leading-[1.06] text-[#111113]">
              Lifetime free. No charge.
              <br />
              Ads only after March 2027.
            </h2>
            <p className="mt-4 text-[15px] sm:text-[15.5px] leading-[1.68] text-neutral-600 max-w-[580px]">
              Every habit bar, live 24h quit timer, cloud backup, and all 20 Boy/Girl evolution artworks are free forever. Right now Timora has <strong className="text-[#111113]">zero ads</strong> ({daysLeft} days remaining through March 31, 2027). When light ads arrive later, any paid option will <strong className="text-[#111113]">only</strong> be to remove ads.
            </p>
          </div>
          <div className="md:col-span-4 flex flex-col md:items-end">
            <p className="text-[58px] sm:text-[76px] font-extrabold leading-none tracking-[-0.05em] text-[#111113] tabular-nums">
              ₹0
            </p>
            <p className="text-[13px] font-semibold text-neutral-500 mt-1">
              Forever · No sign-in to download
            </p>
          </div>
        </div>
      </div>

      {/* Notion-clean hairline Download + Changelog band */}
      <div className="mx-auto max-w-[1160px] px-5 md:px-8 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div
          ref={guideReveal.ref}
          className={`reveal ${guideReveal.visible ? 'is-visible' : ''} lg:col-span-5`}
        >
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-neutral-400">
            Quick Install
          </p>
          <h3 className="mt-1.5 text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#111113]">
            Timora v{manifest.versionName}
          </h3>
          <p className="mt-1 text-[13px] font-medium text-neutral-500 tabular-nums">
            Build {manifest.versionCode} · Android 8+ · ~28.3 MB
          </p>

          <div className="mt-6 space-y-4 border-t border-neutral-200/80 pt-6 text-[13.5px] text-neutral-600">
            <p><strong className="text-[#111113] mr-2 tabular-nums">01</strong>Download <span className="font-mono text-[12.5px] text-[#111113]">Timora.apk</span> directly from GitHub Raw.</p>
            <p><strong className="text-[#111113] mr-2 tabular-nums">02</strong>Tap the APK and allow “Install unknown apps” once.</p>
            <p><strong className="text-[#111113] mr-2 tabular-nums">03</strong>Future updates download automatically inside Settings.</p>
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <a
              href={GITHUB_APK_URL}
              download="Timora.apk"
              className="btn-sheen group inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#111113] text-white text-[14px] font-semibold hover:bg-[#27272d] active:scale-95 transition-all"
            >
              <ArrowDownToLine className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
              Download APK
            </a>
            <a
              href={GITHUB_APK_FALLBACK_URL}
              download="Timora.apk"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-neutral-300 text-neutral-700 text-[14px] font-semibold hover:border-[#111113] hover:text-[#111113] active:scale-95 transition"
            >
              Mirror
            </a>
          </div>

          {manifest.sha256 && (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-neutral-200/80 pt-4">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-400">
                  SHA-256
                </p>
                <p className="text-[11px] font-mono text-neutral-500 truncate">
                  {manifest.sha256}
                </p>
              </div>
              <button
                type="button"
                onClick={copySha}
                className="shrink-0 h-9 px-2 inline-flex items-center gap-1 text-[12px] font-bold text-[#111113] hover:underline"
              >
                {copiedSha ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSha ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {/* Clean Notion-style release log rows */}
        <div
          ref={logReveal.ref}
          className={`reveal ${logReveal.visible ? 'is-visible' : ''} lg:col-span-7 divide-y divide-neutral-200/80 border-t border-neutral-200/80`}
          style={{ transitionDelay: '120ms' }}
        >
          {visibleReleases.map((rel, i) => (
            <div key={rel.versionCode} className="py-5 first:pt-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-[16px] font-extrabold text-[#111113]">
                    v{rel.versionName}
                  </span>
                  {i === 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#111113] text-[10px] font-extrabold uppercase tracking-wider">
                      Latest
                    </span>
                  )}
                </div>
                <span className="text-[12px] font-medium text-neutral-400 tabular-nums">
                  Build {rel.versionCode}
                </span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-[13.5px] text-neutral-600 leading-relaxed">
                {rel.points.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-neutral-300 font-bold select-none">—</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {manifest.releases.length > 3 && (
            <div className="pt-5">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="h-10 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#111113] hover:underline"
              >
                {showAll ? 'Show fewer' : `Show all ${manifest.releases.length} releases`}
                <ChevronDown className={`w-4 h-4 transition-transform ${showAll ? 'rotate-180' : ''}`} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
