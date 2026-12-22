import React, { useEffect, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { GITHUB_APK_URL } from '../data/timoraData';

interface NavbarProps {
  versionName: string;
  onOpenInstall: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ versionName, onOpenInstall }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl border-b border-neutral-200/80 shadow-[0_2px_16px_rgba(17,17,19,0.04)] py-2.5'
          : 'bg-white/0 py-3.5 md:py-4'
      }`}
    >
      <div className="mx-auto max-w-[1180px] px-5 md:px-8 flex items-center justify-between gap-4">
        {/* Left brand mark matching Blobs crisp simplicity */}
        <a href="#top" className="flex items-center gap-2.5 group shrink-0">
          <img
            src="/logo/android-chrome-192x192.png"
            alt="Timora logo"
            className="w-8 h-8 rounded-[10px] shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
          />
          <span className="text-[19px] font-extrabold tracking-[-0.03em] text-[#111113]">
            timora
          </span>
        </a>

        {/* Center minimal nav links */}
        <nav className="hidden md:flex items-center gap-8 text-[14px] font-medium text-neutral-500">
          <a href="#crew" className="hover:text-[#111113] transition-colors">
            Meet the crew
          </a>
          <a href="#promise" className="hover:text-[#111113] transition-colors">
            Free promise
          </a>
          <a href="#evolution" className="hover:text-[#111113] transition-colors">
            Evolution
          </a>
          <button
            type="button"
            onClick={onOpenInstall}
            className="hover:text-[#111113] transition-colors"
          >
            How it works
          </button>
        </nav>

        {/* Right solid ink Download pill */}
        <a
          href={GITHUB_APK_URL}
          download="Timora.apk"
          className="inline-flex items-center gap-2 h-10 px-4 md:px-5 rounded-full bg-[#111113] text-white text-[13.5px] font-semibold tracking-[-0.01em] shadow-pill hover:bg-[#232328] active:scale-95 transition-all shrink-0"
        >
          <ArrowDownToLine className="w-4 h-4" />
          <span>Download APK</span>
          <span className="hidden sm:inline text-neutral-400 font-medium text-[12px]">
            v{versionName}
          </span>
        </a>
      </div>
    </header>
  );
};
