import { ArrowUpRight, Check, Copy, Share2 } from 'lucide-react';
import { useState } from 'react';
import {
  buildShipRadarMarkdownBadge,
  getSafeExternalHref,
} from '../lib/urlUtils';
import { LaunchTier, ProductLaunch } from '../types/launch';
import { ProductIcon } from './ProductIcon';

interface FeaturedSpotlightProps {
  featuredLaunches: ProductLaunch[];
  votedIds: string[];
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  onUpvote: (id: string) => void;
  onShareLaunch: (launch: ProductLaunch) => void;
  onOpenSubmit: (tier?: LaunchTier) => void;
}

export function FeaturedSpotlight({
  featuredLaunches,
  votedIds,
  isLoading,
  isSupabaseConfigured,
  onUpvote,
  onShareLaunch,
  onOpenSubmit,
}: FeaturedSpotlightProps) {
  const [copiedBadgeId, setCopiedBadgeId] = useState<string | null>(null);

  const handleCopyMarkdown = async (launch: ProductLaunch) => {
    const markdown = buildShipRadarMarkdownBadge(launch.name, launch.url);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedBadgeId(launch.id);
      setTimeout(() => setCopiedBadgeId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      id="spotlight"
      className="pointer-events-none relative z-10 mx-auto max-w-6xl bg-transparent px-4 pt-6 pb-14 sm:px-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
            ⚡ PINNED FEATURED LAUNCHES
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Verified Hero Booster &amp; Featured Spotlight slots from live
            Supabase records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenSubmit('featured')}
          className="pointer-events-auto self-start sm:self-auto font-mono text-xs font-bold uppercase tracking-wide text-amber-700 hover:text-amber-900 dark:text-amber-400 dark:hover:text-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          ⚡ LOCK FEATURED SPOT ($29) →
        </button>
      </div>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className="h-52 animate-pulse rounded-lg border border-zinc-200 bg-white/40 dark:border-zinc-800/70 dark:bg-zinc-950/35 p-5"
            />
          ))}
        </div>
      ) : featuredLaunches.length === 0 ? (
        <div className="pointer-events-auto mt-6 flex flex-col items-center justify-between gap-4 rounded-lg border border-zinc-300/80 border-t-2 border-t-amber-500 bg-white/55 p-7 text-center dark:border-zinc-800/70 dark:bg-zinc-950/35 sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
              {isSupabaseConfigured
                ? 'NO FEATURED LAUNCHES PINNED YET'
                : 'CONNECT SUPABASE TO LOAD FEATURED LAUNCHES'}
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {isSupabaseConfigured
                ? 'Only verified Hero and Featured rows from public.launches appear here. Claim the first pinned spot for your December sprint ship.'
                : 'Configure your Supabase URL and Anon Key to display live Featured and Hero launches.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSubmit('featured')}
            className="rounded border border-amber-500/60 bg-amber-500/15 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-amber-800 hover:bg-amber-500/25 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ⚡ CLAIM FEATURED SPOT ($29)
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featuredLaunches.map((launch) => {
            const hasVoted = votedIds.includes(launch.id);
            const isHero = launch.tier === 'hero';
            const isCopied = copiedBadgeId === launch.id;

            return (
              <article
                key={launch.id}
                className={`pointer-events-auto flex flex-col justify-between rounded-lg border border-zinc-300/80 border-t-2 bg-white/60 p-5 transition-colors duration-150 hover:border-zinc-900 dark:border-zinc-800/70 dark:bg-zinc-950/40 dark:hover:border-[#d1fe17]/50 ${
                  isHero
                    ? 'border-t-[#4d6400] dark:border-t-[#d1fe17]'
                    : 'border-t-amber-500 dark:border-t-amber-400'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider ${
                        isHero
                          ? 'border-[#4d6400]/30 bg-[#d1fe17]/30 text-zinc-900 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17]'
                          : 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300'
                      }`}
                    >
                      {isHero ? 'HERO BOOSTER' : 'FEATURED'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(launch)}
                      title="Copy Markdown Featured on ShipRadar badge"
                      className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-white/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-[#d1fe17] transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check
                            className="h-3 w-3 text-[#4d6400] dark:text-[#d1fe17]"
                            aria-hidden="true"
                          />
                          <span className="text-[#4d6400] dark:text-[#d1fe17]">
                            COPIED
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>COPY BADGE</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-4 flex items-start gap-3.5">
                    <ProductIcon
                      name={launch.name}
                      tier={launch.tier}
                      category={launch.category}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-extrabold tracking-tight text-zinc-950 dark:text-white truncate">
                        {launch.name}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        <span className="truncate uppercase">
                          {launch.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{launch.maker_handle}</span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 line-clamp-2">
                    {launch.tagline}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800/80 pt-3.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpvote(launch.id)}
                      disabled={hasVoted}
                      aria-pressed={hasVoted}
                      className={`inline-flex items-center rounded border px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${
                        hasVoted
                          ? 'border-[#4d6400]/50 bg-[#d1fe17]/30 text-zinc-950 dark:border-[#d1fe17]/60 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17] cursor-default'
                          : 'border-zinc-300 bg-white/80 text-zinc-800 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-200 dark:hover:border-[#d1fe17]/50 cursor-pointer'
                      }`}
                    >
                      ▲ {launch.upvotes}
                    </button>

                    <button
                      type="button"
                      onClick={() => onShareLaunch(launch)}
                      aria-label={`Share ${launch.name} launch card`}
                      className="inline-flex items-center justify-center rounded border border-zinc-300 bg-white/80 p-1.5 text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-white transition-colors duration-150 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <a
                    href={getSafeExternalHref(launch.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#4d6400] hover:text-zinc-950 dark:text-[#d1fe17] dark:hover:text-[#e5ff70] transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <span>VISIT LIVE APP</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
