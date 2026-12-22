import React, { useEffect, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { GITHUB_APK_URL } from '../data/timoraData';

interface NavbarProps {
  versionName: string;
  darkMode: boolean;
  onOpenInstall: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  versionName,
  darkMode,
  onOpenInstall,
}) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        darkMode
          ? 'bg-[#0B0C10]/70 backdrop-blur-xl border-b border-white/10 py-3 text-white'
          : scrolled
            ? 'bg-white/95 backdrop-blur-xl border-b border-neutral-200/70 py-3 text-[#111113]'
            : 'bg-transparent py-4 text-[#111113]'
      }`}
    >
      <div className="mx-auto max-w-[1220px] px-5 md:px-8 flex items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5 shrink-0 group">
          <img
            src="/logo/android-chrome-192x192.png"
            alt="Timora"
            className="w-7 h-7 rounded-[8px] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
          />
          <span className="text-[17px] font-extrabold tracking-[-0.03em]">
            Timora
          </span>
        </a>

        <nav
          className={`hidden md:flex items-center gap-7 text-[13.5px] font-medium transition-colors ${
            darkMode ? 'text-white/70' : 'text-neutral-500'
          }`}
        >
          <a
            href="#story"
            className={darkMode ? 'hover:text-white transition' : 'hover:text-[#111113] transition'}
          >
            Showcase
          </a>
          <a
            href="#evolution"
            className={darkMode ? 'hover:text-white transition' : 'hover:text-[#111113] transition'}
          >
            Evolutions
          </a>
          <a
            href="#releases"
            className={darkMode ? 'hover:text-white transition' : 'hover:text-[#111113] transition'}
          >
            Changelog
          </a>
          <button
            type="button"
            onClick={onOpenInstall}
            className={darkMode ? 'hover:text-white transition' : 'hover:text-[#111113] transition'}
          >
            Install guide
          </button>
        </nav>

        <a
          href={GITHUB_APK_URL}
          download="Timora.apk"
          className={`inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-semibold tracking-[-0.01em] transition-all active:scale-95 shrink-0 ${
            darkMode
              ? 'bg-[#FACC15] text-[#111113] hover:bg-[#FDE047]'
              : 'bg-[#111113] text-white hover:bg-[#26262C]'
          }`}
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span>Get APK</span>
          <span className={`hidden sm:inline text-[11.5px] ${darkMode ? 'text-[#111113]/65' : 'text-white/55'}`}>
            v{versionName}
          </span>
        </a>
      </div>
    </header>
  );
};
