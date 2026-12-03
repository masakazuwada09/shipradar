import { ArrowUpRight, Check, Copy, Share2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  buildShipRadarMarkdownBadge,
  getDisplayDomain,
  getSafeExternalHref,
} from '../lib/urlUtils';
import { LaunchTier, ProductLaunch } from '../types/launch';
import { LaunchPreviewBackdrop } from './LaunchPreviewBackdrop';
import { ProductIcon } from './ProductIcon';

interface FeaturedSpotlightProps {
  featuredLaunches: ProductLaunch[];
  votedIds: string[];
  isLoading: boolean;
  onUpvote: (id: string) => void;
  onShareLaunch: (launch: ProductLaunch) => void;
  onOpenSubmit: (tier?: LaunchTier) => void;
}

export function FeaturedSpotlight({
  featuredLaunches,
  votedIds,
  isLoading,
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
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PINNED SPOTLIGHT · MAXIMUM VISIBILITY</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
            ⚡ FEATURED SHIPS
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Pinned Hero Booster &amp; Featured launches spotlighted above the
            live directory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenSubmit('featured')}
          className="pointer-events-auto self-start sm:self-auto rounded border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wide text-amber-800 hover:bg-amber-500/25 dark:border-amber-400/45 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          ⚡ LOCK FEATURED SPOT ($9) →
        </button>
      </div>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className="h-56 animate-pulse rounded-xl border border-amber-500/25 bg-white/60 dark:border-amber-500/20 dark:bg-zinc-950/60 p-5"
            />
          ))}
        </div>
      ) : featuredLaunches.length === 0 ? (
        <div className="pointer-events-auto relative mt-6 overflow-hidden rounded-xl border border-amber-500/45 bg-white/90 shadow-[0_16px_42px_-16px_rgba(245,158,11,0.3)] backdrop-blur-md dark:border-amber-400/35 dark:bg-[#09090b]/90 dark:shadow-[0_16px_42px_-16px_rgba(245,158,11,0.22)]">
          <div
            aria-hidden="true"
            className="h-1 w-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-amber-500/12 blur-3xl dark:bg-amber-400/10"
          />
          <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/10 dark:text-amber-300">
                ★ SPOTLIGHT SLOTS OPEN · $9 ONE-TIME
              </div>
              <h3 className="mt-3 font-display text-xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white sm:text-2xl">
                PIN YOUR DECEMBER 2026 SHIP IN THE FEATURED SPOTLIGHT
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Put your product at the very top of ShipRadar with a live
                website preview card, verified spotlight badge, and direct
                traffic before the Dec 16 sprint deadline.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                <span className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-[#0d1015]">
                  ★ Pinned Above Leaderboard
                </span>
                <span className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-[#0d1015]">
                  25% Live Site Preview
                </span>
                <span className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 dark:border-zinc-800 dark:bg-[#0d1015]">
                  Dofollow Link + Share Card
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <button
                type="button"
                onClick={() => onOpenSubmit('featured')}
                className="inline-flex items-center justify-center gap-2 rounded border border-amber-600/40 bg-amber-500 px-5 py-3 font-mono text-xs font-extrabold uppercase tracking-wide text-zinc-950 shadow-[0_8px_24px_-6px_rgba(245,158,11,0.5)] hover:bg-amber-400 transition-colors whitespace-nowrap cursor-pointer"
              >
                ⚡ CLAIM FEATURED SPOT ($9)
              </button>
              <span className="text-center font-mono text-[10px] uppercase tracking-wider text-zinc-500 sm:text-right">
                Instant activation · Lifetime Dec listing
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredLaunches.map((launch) => {
            const hasVoted = votedIds.includes(launch.id);
            const isHero = launch.tier === 'hero';
            const isCopied = copiedBadgeId === launch.id;
            const domain = getDisplayDomain(launch.url);

            return (
              <article
                key={launch.id}
                className={`group pointer-events-auto relative overflow-hidden flex flex-col justify-between rounded-xl border bg-white/92 backdrop-blur-md transition-all duration-150 dark:bg-[#09090b]/92 ${
                  isHero
                    ? 'border-[#4d6400]/50 shadow-[0_14px_40px_-14px_rgba(209,254,23,0.28)] hover:border-[#4d6400] dark:border-[#d1fe17]/45 dark:shadow-[0_14px_40px_-14px_rgba(209,254,23,0.2)] dark:hover:border-[#d1fe17]'
                    : 'border-amber-500/50 shadow-[0_14px_40px_-14px_rgba(245,158,11,0.28)] hover:border-amber-600 dark:border-amber-400/40 dark:shadow-[0_14px_40px_-14px_rgba(245,158,11,0.2)] dark:hover:border-amber-400'
                }`}
              >
                {/* Top spotlight accent strip */}
                <div
                  aria-hidden="true"
                  className={`relative z-20 h-1 w-full ${
                    isHero
                      ? 'bg-gradient-to-r from-[#4d6400] via-[#d1fe17] to-[#d1fe17]/20 dark:from-[#d1fe17] dark:via-[#d1fe17]/80 dark:to-transparent'
                      : 'bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500/20'
                  }`}
                />

                {/* Subtle spotlight radial glow */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -left-12 -top-12 z-0 h-44 w-44 rounded-full blur-2xl ${
                    isHero
                      ? 'bg-[#d1fe17]/14 dark:bg-[#d1fe17]/10'
                      : 'bg-amber-500/14 dark:bg-amber-400/10'
                  }`}
                />

                <LaunchPreviewBackdrop
                  url={launch.url}
                  widthClass="w-3/4 sm:w-[62%]"
                />

                <div className="relative z-10 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                        isHero
                          ? 'border-[#4d6400]/40 bg-[#d1fe17]/35 text-zinc-950 dark:border-[#d1fe17]/50 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17]'
                          : 'border-amber-500/55 bg-amber-500/20 text-amber-900 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {isHero ? '⚡ HERO BOOSTER' : '★ FEATURED SHIP'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(launch)}
                      title="Copy Markdown Featured on ShipRadar badge"
                      className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015]/95 dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-[#d1fe17] transition-colors cursor-pointer"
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

                  <div className="mt-4 flex items-center gap-4">
                    <ProductIcon
                      name={launch.name}
                      url={launch.url}
                      tier={launch.tier}
                      category={launch.category}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white truncate">
                        {launch.name}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        <span className="uppercase">{launch.category}</span>
                        {launch.ship_type && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="uppercase">{launch.ship_type}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{launch.maker_handle}</span>
                      </div>
                      {domain && (
                        <div className="mt-0.5 truncate font-mono text-[11px] font-medium text-zinc-500">
                          {domain}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 line-clamp-2">
                    {launch.tagline}
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2 border-t border-zinc-200/80 bg-zinc-50/85 px-5 py-3.5 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-[#0d1015]/85">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpvote(launch.id)}
                      disabled={hasVoted}
                      aria-pressed={hasVoted}
                      className={`inline-flex items-center rounded border px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${
                        hasVoted
                          ? 'border-[#4d6400]/50 bg-[#d1fe17]/35 text-zinc-950 dark:border-[#d1fe17]/60 dark:bg-[#d1fe17]/20 dark:text-[#d1fe17] cursor-default'
                          : 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-[#d1fe17]/50 cursor-pointer'
                      }`}
                    >
                      ▲ {launch.upvotes}
                    </button>

                    <button
                      type="button"
                      onClick={() => onShareLaunch(launch)}
                      aria-label={`Share ${launch.name} launch card`}
                      className="inline-flex items-center justify-center rounded border border-zinc-300 bg-white p-1.5 text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-700 dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-white transition-colors duration-150 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <a
                    href={getSafeExternalHref(launch.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 rounded px-3 py-1.5 font-mono text-[11px] font-extrabold uppercase tracking-wide text-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      isHero
                        ? 'bg-[#d1fe17] hover:bg-[#dcff4d]'
                        : 'bg-amber-400 hover:bg-amber-300'
                    }`}
                  >
                    <span>VISIT APP</span>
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
