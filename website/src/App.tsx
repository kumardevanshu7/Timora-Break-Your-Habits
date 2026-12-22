import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { GoToTopButton } from './components/GoToTopButton';
import { InstallModal } from './components/InstallModal';
import { LogoPreloader } from './components/LogoPreloader';
import { Navbar } from './components/Navbar';
import { ScrollStoryStage } from './components/ScrollStoryStage';
import { StackDeck } from './components/StackDeck';
import {
  GITHUB_APK_URL,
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
  const [navDark, setNavDark] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const handleLoaderDone = useCallback(() => {
    setRevealed(true);
  }, []);

  // Silky momentum scroll that powers both the pinned hero story & stacked slide deck
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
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

  // Load bundled manifest first, then upgrade to live GitHub Raw manifest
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
          // silently keep current snapshot
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Flip navbar cleanly back to light when leaving the hero blueprint curtain
  useEffect(() => {
    const onScroll = () => {
      const story = document.getElementById('story');
      if (!story) return;
      if (story.getBoundingClientRect().bottom <= 80) {
        setNavDark(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#111113] flex flex-col">
      {/* Pure white 2s Timora logo splash that zooms out cleanly into the site */}
      <LogoPreloader onComplete={handleLoaderDone} />

      <div className="flex-1 flex flex-col">
        <Navbar
          versionName={manifest.versionName}
          darkMode={navDark}
          onOpenInstall={() => setInstallOpen(true)}
        />

        <main className="flex-1">
          <ScrollStoryStage
            versionName={manifest.versionName}
            versionCode={manifest.versionCode}
            revealed={revealed}
            onOpenInstall={() => setInstallOpen(true)}
            onDarkChange={setNavDark}
          />

          <StackDeck
            manifest={manifest}
            onOpenInstall={() => setInstallOpen(true)}
          />
        </main>
      </div>

      <GoToTopButton />

      <InstallModal
        open={installOpen}
        versionName={manifest.versionName}
        onClose={() => setInstallOpen(false)}
      />
    </div>
  );
}
