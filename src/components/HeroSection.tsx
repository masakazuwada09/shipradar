import { ArrowUpRight, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSafeExternalHref } from '../lib/urlUtils';
import { LaunchTier, ProductLaunch } from '../types/launch';
import { LaunchPreviewBackdrop } from './LaunchPreviewBackdrop';
import { ProductIcon } from './ProductIcon';

const SPRINT_DEADLINE_UTC = Date.UTC(2026, 11, 16, 21, 0, 0); // Dec 16, 2026 21:00 UTC

interface CountdownState {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
}

function getCountdown(): CountdownState {
  const diff = SPRINT_DEADLINE_UTC - Date.now();
  if (diff <= 0) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      expired: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    expired: false,
  };
}

interface HeroSectionProps {
  totalShips: number;
  featuredSlotsCount: number;
  totalUpvotes: number;
  heroLaunches: ProductLaunch[];
  votedIds: string[];
  onUpvote: (id: string) => void;
  onOpenSubmit: (tier?: LaunchTier) => void;
  onShareLaunch: (launch: ProductLaunch) => void;
}

export function HeroSection({
  totalShips,
  featuredSlotsCount,
  totalUpvotes,
  heroLaunches,
  votedIds,
  onUpvote,
  onOpenSubmit,
  onShareLaunch,
}: HeroSectionProps) {
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    getCountdown()
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const primaryHero = heroLaunches[0];
  const hasVoted = primaryHero ? votedIds.includes(primaryHero.id) : false;

  return (
    <section
      id="top"
      className="pointer-events-none relative z-10 bg-transparent"
    >
      <div className="mx-auto max-w-6xl px-4 pt-24 pb-8 sm:px-6 lg:pt-28 lg:pb-10">
        <div className="flex flex-col justify-center lg:max-w-[58%]">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Independent Community Launch Directory · Dec 2026 Builders
          </div>

          {/* Live Countdown matching Hero Headline size, high contrast olive-lime in light mode and #d1fe17 in dark mode */}
          <div
            aria-label="Time remaining until December 16 2026 deadline"
            className="mb-3 font-display text-3xl font-extrabold tracking-tight text-[#4d6400] dark:text-[#d1fe17] tabular-nums sm:text-5xl sm:leading-[1.03]"
          >
            {countdown.expired ? (
              <span>DEC 16 SPRINT DEADLINE REACHED</span>
            ) : (
              <span>
                {countdown.days}d : {countdown.hours}h : {countdown.minutes}m
                {' : '}
                {countdown.seconds}s LEFT TO SHIP
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white text-balance sm:text-5xl sm:leading-[1.03]">
            SHIP OR DIE. GET YOUR LAUNCH SEEN BEFORE DEC 16.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            The real-time launch leaderboard for solo builders shipping in the
            December 2026 sprint. Submit free in 15 seconds, earn upvotes, and
            lock a Featured Spotlight slot.
          </p>

          <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onOpenSubmit('free')}
              className="inline-flex items-center justify-center rounded border border-[#d1fe17]/80 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d1fe17]"
            >
              + SUBMIT YOUR SHIP (FREE)
            </button>

            <button
              type="button"
              onClick={() => onOpenSubmit('featured')}
              className="inline-flex items-center justify-center gap-2 rounded border border-amber-500/60 bg-amber-500/15 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-amber-800 hover:bg-amber-500/25 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 dark:hover:border-amber-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              ⚡ CLAIM FEATURED SPOT ($9)
            </button>
          </div>

          {/* Live Monospace Stat Strip from Supabase */}
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-200 dark:border-zinc-800/80 pt-5 font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
            <span className="rounded border border-zinc-300 bg-white/80 dark:border-zinc-800 dark:bg-[#0d1015]/90 px-2.5 py-1">
              [ TOTAL SHIPS:{' '}
              <span className="text-[#4d6400] dark:text-[#d1fe17]">{totalShips}</span> ]
            </span>
            <span className="text-zinc-400 dark:text-zinc-700" aria-hidden="true">
              •
            </span>
            <span className="rounded border border-zinc-300 bg-white/80 dark:border-zinc-800 dark:bg-[#0d1015]/90 px-2.5 py-1">
              [ FEATURED SLOTS:{' '}
              <span className="text-amber-600 dark:text-amber-400">{featuredSlotsCount}</span> ]
            </span>
            <span className="text-zinc-400 dark:text-zinc-700" aria-hidden="true">
              •
            </span>
            <span className="rounded border border-zinc-300 bg-white/80 dark:border-zinc-800 dark:bg-[#0d1015]/90 px-2.5 py-1">
              [ TOTAL UPVOTES:{' '}
              <span className="text-[#4d6400] dark:text-[#d1fe17]">{totalUpvotes}</span> ]
            </span>
          </div>
        </div>

        {/* Pinned Hero Booster Banner (shown when a live Hero launch exists in Supabase) */}
        {primaryHero && (
          <div className="group pointer-events-auto relative mt-8 overflow-hidden flex flex-col justify-between gap-5 rounded-xl border border-[#4d6400]/45 border-t-2 border-t-[#4d6400] bg-white/90 p-5 shadow-[0_14px_38px_-14px_rgba(209,254,23,0.25)] dark:border-zinc-800/80 dark:border-t-[#d1fe17] dark:bg-zinc-950/90 backdrop-blur-md sm:flex-row sm:items-center">
            <LaunchPreviewBackdrop url={primaryHero.url} />

            <div className="relative z-10 flex min-w-0 items-center gap-4">
              <ProductIcon
                name={primaryHero.name}
                url={primaryHero.url}
                tier={primaryHero.tier}
                category={primaryHero.category}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded border border-[#4d6400]/30 bg-[#d1fe17]/30 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-900 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17]">
                    HERO BOOSTER
                  </span>
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#4d6400] dark:text-[#d1fe17]">
                    SHIPPED
                  </span>
                  <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    {primaryHero.category.toUpperCase()}
                    {primaryHero.ship_type
                      ? ` · ${primaryHero.ship_type.toUpperCase()}`
                      : ''}{' '}
                    · {primaryHero.maker_handle}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white truncate">
                  {primaryHero.name}
                </h2>
                <p className="mt-0.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {primaryHero.tagline}
                </p>
              </div>
            </div>

            <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onUpvote(primaryHero.id)}
                disabled={hasVoted}
                aria-pressed={hasVoted}
                className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${
                  hasVoted
                    ? 'border-[#4d6400]/50 bg-[#d1fe17]/30 text-zinc-950 dark:border-[#d1fe17]/60 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17] cursor-default'
                    : 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-200 dark:hover:border-[#d1fe17]/50 cursor-pointer'
                }`}
              >
                <span>▲ {primaryHero.upvotes}</span>
              </button>

              <button
                type="button"
                onClick={() => onShareLaunch(primaryHero)}
                aria-label={`Share ${primaryHero.name} launch card`}
                className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-zinc-100 px-3 py-1.5 font-mono text-xs font-medium text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-white transition-colors duration-150 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SHARE</span>
              </button>

              <a
                href={getSafeExternalHref(primaryHero.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-zinc-900 px-3 py-1.5 font-mono text-xs font-bold uppercase text-white hover:bg-zinc-800 dark:border-zinc-700 dark:hover:border-[#d1fe17]/50 dark:hover:text-[#d1fe17] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <span>VISIT LIVE APP</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
