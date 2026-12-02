import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LaunchTier } from '../types/launch';

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSubmit: (tier?: LaunchTier) => void;
  onOpenPrivacy: () => void;
}

export function Navbar({
  isDark,
  onToggleTheme,
  onOpenSubmit,
  onOpenPrivacy,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
        isScrolled
          ? 'border-b border-zinc-200 bg-white/85 dark:border-zinc-800/80 dark:bg-[#09090b]/85 backdrop-blur-md'
          : 'pointer-events-none border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="pointer-events-auto inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d1fe17] rounded"
        >
          <img
            src="/assets/aistudio/Screenshot_2026-12-02_083247_0f84ec34.png"
            alt="ShipRadar logo"
            className="h-7 w-7 rounded-full object-cover shrink-0"
          />
          <span>ShipRadar</span>
        </a>

        <nav
          aria-label="Primary"
          className="pointer-events-auto hidden md:flex items-center gap-7 font-mono text-xs font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
        >
          <a
            href="#spotlight"
            className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Spotlight
          </a>
          <a
            href="#directory"
            className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Leaderboard
          </a>
          <a
            href="#revenue-leaderboard"
            className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Revenue
          </a>
          <a
            href="#launch-tiers"
            className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Tiers
          </a>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0 uppercase cursor-pointer"
          >
            Privacy
          </button>
        </nav>

        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-zinc-300 bg-white/80 text-zinc-800 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#09090b]/80 dark:text-zinc-200 dark:hover:border-[#d1fe17]/60 dark:hover:text-[#d1fe17] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d1fe17]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenSubmit('free')}
            className="rounded border border-[#d1fe17]/80 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wide text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d1fe17]"
          >
            + Submit Ship
          </button>
        </div>
      </div>
    </header>
  );
}
