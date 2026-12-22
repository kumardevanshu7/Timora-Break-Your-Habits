import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { ArrowDownToLine } from 'lucide-react';
import { EvolutionSandbox } from './components/EvolutionSandbox';
import { FreePromiseSection } from './components/FreePromiseSection';
import { HeroStage } from './components/HeroStage';
import { InstallModal } from './components/InstallModal';
import { Navbar } from './components/Navbar';
import { ReleaseAndGuide } from './components/ReleaseAndGuide';
import {
  GITHUB_APK_URL,
  GITHUB_REPO,
  LIVE_MANIFEST_URL,
  LOCAL_MANIFEST_URL,
  type VersionManifest,
} from './data/timoraData';

const FALLBACK_MANIFEST: VersionManifest = {
  versionCode: 12,
  versionName: '2.0.11',
  apkUrl: GITHUB_APK_URL,
  sha256: 'a51a1f6a1c34f09f0d7b5a26315fb910fb98ae1ae312a630051eedca95a426f3',
  notes: 'Latest Timora Android release.',
  updatedAt: '2026-12-22T19:04:00Z',
  releases: [
    {
      versionCode: 12,
      versionName: '2.0.11',
      updatedAt: '2026-12-22T19:04:00Z',
      points: [
        'Safe pull -> merge -> push cloud sync with tombstones & offline queue',
        'Live 24h quit timer auto-sync and archive timer pause',
        'Reminder re-sync after login and smoother OTA update guards',
      ],
    },
  ],
};

export function App() {
  const [manifest, setManifest] = useState<VersionManifest>(FALLBACK_MANIFEST);
  const [installOpen, setInstallOpen] = useState(false);

  // Smooth scrolling (fast native Android touch untouched)
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      syncTouch: false,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Load bundled manifest immediately, then upgrade to live GitHub Raw manifest
  useEffect(() => {
    let active = true;
    const load = async () => {
      for (const url of [LOCAL_MANIFEST_URL, `${LIVE_MANIFEST_URL}?cb=${Date.now()}`]) {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) continue;
          const data = (await res.json()) as Partial<VersionManifest>;
          if (
            active &&
            typeof data.versionCode === 'number' &&
            typeof data.versionName === 'string' &&
            Array.isArray(data.releases)
          ) {
            setManifest({
              versionCode: data.versionCode,
              versionName: data.versionName,
              apkUrl: data.apkUrl || GITHUB_APK_URL,
              sha256: data.sha256,
              notes: data.notes ?? '',
              updatedAt: data.updatedAt ?? '',
              releases: data.releases,
            });
          }
        } catch {
          // silently fall back to snapshot
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#111113] flex flex-col">
      <Navbar
        versionName={manifest.versionName}
        onOpenInstall={() => setInstallOpen(true)}
      />

      <main className="flex-1">
        <HeroStage
          versionName={manifest.versionName}
          versionCode={manifest.versionCode}
          onOpenInstall={() => setInstallOpen(true)}
        />

        <FreePromiseSection />

        <EvolutionSandbox />

        <ReleaseAndGuide manifest={manifest} />

        {/* Final Minimalist Studio CTA with Swinging Hanging Mascot */}
        <section className="relative mx-auto max-w-[1040px] px-5 md:px-8 pt-6 pb-20">
          <div className="relative rounded-[36px] border border-neutral-200/85 bg-[#FAFAFB] px-6 sm:px-10 pt-16 pb-14 text-center overflow-hidden">
            {/* Hanging mascot string dropped from top border */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
              <div className="w-[2px] h-7 bg-neutral-300" />
              <img
                src="/mascot/flame-hanging.png"
                alt="Hanging Flame mascot"
                className="w-20 h-20 -mt-3 object-contain anim-swing drop-shadow-[0_10px_18px_rgba(17,17,19,0.12)]"
              />
            </div>

            <div className="mt-10 flex items-end justify-center gap-6">
              <img
                src="/mascot/flame-cheer.png"
                alt="Cheering Flame mascot"
                className="hidden sm:block w-24 h-24 object-contain anim-idle-2 drop-shadow-[0_12px_18px_rgba(17,17,19,0.1)]"
              />
              <div className="max-w-[460px]">
                <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.04em] leading-[1.06] text-[#111113]">
                  Ready to break your habits?
                </h2>
                <p className="mt-3 text-[15px] text-neutral-500 font-medium">
                  Lifetime free. Zero ads until after March 2027. No sign-in needed to download.
                </p>
                <a
                  href={GITHUB_APK_URL}
                  download="Timora.apk"
                  className="mt-6 inline-flex items-center gap-2.5 h-[52px] px-7 rounded-full bg-[#111113] text-white text-[15px] font-semibold shadow-pill hover:bg-[#232328] hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                >
                  <ArrowDownToLine className="w-[18px] h-[18px]" />
                  Download Timora v{manifest.versionName}
                </a>
              </div>
              <img
                src="/mascot/flame-all-done.png"
                alt="All Done Chill Flame mascot"
                className="hidden sm:block w-24 h-24 object-contain anim-idle-0 drop-shadow-[0_12px_18px_rgba(17,17,19,0.1)]"
              />
            </div>
          </div>
        </section>
      </main>

      {/* Ultra-minimal Blobs-style editorial footer */}
      <footer className="border-t border-neutral-200/80 py-7 bg-white">
        <div className="mx-auto max-w-[1180px] px-5 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] font-medium text-neutral-400">
          <div className="flex items-center gap-3">
            <span className="w-6 h-px bg-neutral-300" />
            <span className="uppercase tracking-[0.14em] text-[10.5px] font-semibold">
              A more capable you
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={`https://github.com/${GITHUB_REPO}`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111113] transition-colors"
            >
              GitHub
            </a>
            <span>•</span>
            <span>Timora by Arigato Labs</span>
            <span>•</span>
            <span>Free forever</span>
          </div>
        </div>
      </footer>

      <InstallModal
        open={installOpen}
        versionName={manifest.versionName}
        onClose={() => setInstallOpen(false)}
      />
    </div>
  );
}
