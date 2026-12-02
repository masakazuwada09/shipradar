import { Database } from 'lucide-react';
import { LaunchTier } from '../types/launch';

interface FooterProps {
  isSupabaseConfigured: boolean;
  onOpenSubmit: (tier?: LaunchTier) => void;
  onOpenPrivacy: () => void;
  onOpenSupabaseModal: () => void;
}

export function Footer({
  isSupabaseConfigured,
  onOpenSubmit,
  onOpenPrivacy,
  onOpenSupabaseModal,
}: FooterProps) {
  return (
    <footer className="relative overflow-hidden border-t border-zinc-200 bg-white/80 dark:border-zinc-800/80 dark:bg-[#07080a]">
      <img
        src="/assets/aistudio/Screenshot_2026-12-02_083247_0f84ec34.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-12 h-56 w-56 -rotate-12 select-none rounded-full object-cover grayscale opacity-20 sm:h-64 sm:w-64"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <div className="inline-flex items-center gap-2.5">
              <img
                src="/assets/aistudio/Screenshot_2026-12-02_083247_0f84ec34.png"
                alt="ShipRadar logo"
                className="h-7 w-7 rounded-full object-cover grayscale opacity-80 shrink-0"
              />
              <span className="font-display text-base font-extrabold tracking-tight text-zinc-950 dark:text-white">
                ShipRadar
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              ShipRadar is an independent community launch directory for
              December 2026 builders. Powered by Supabase and Dodo Payments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] font-semibold uppercase text-zinc-600 dark:text-zinc-400">
            <a
              href="#spotlight"
              className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors"
            >
              Spotlight
            </a>
            <a
              href="#directory"
              className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors"
            >
              Leaderboard
            </a>
            <button
              type="button"
              onClick={() => onOpenSubmit('free')}
              className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors uppercase cursor-pointer"
            >
              Submit Ship
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="hover:text-zinc-950 dark:hover:text-[#d1fe17] transition-colors uppercase cursor-pointer"
            >
              Privacy Notice
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-zinc-200 dark:border-zinc-800/80 pt-6 font-mono text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 SHIPRADAR · INDEPENDENT DEC 2026 DIRECTORY ·{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="underline decoration-zinc-400 dark:decoration-zinc-700 underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-300 cursor-pointer"
            >
              PRIVACY NOTICE
            </button>
          </p>

          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={onOpenSupabaseModal}
              className="inline-flex items-center gap-2 self-start rounded border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-amber-800 hover:bg-amber-500/25 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 transition-colors cursor-pointer sm:self-auto"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>SETUP DB</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
