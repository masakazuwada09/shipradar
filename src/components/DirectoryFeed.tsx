import { ArrowUpRight, Search, Share2, X } from 'lucide-react';
import { getSafeExternalHref } from '../lib/urlUtils';
import {
  LaunchCategory,
  LaunchTier,
  ProductLaunch,
  SortOption,
} from '../types/launch';
import { ProductIcon } from './ProductIcon';

const FILTER_OPTIONS: {
  label: string;
  value: 'All' | LaunchCategory;
}[] = [
  { label: 'ALL', value: 'All' },
  { label: 'AI TOOLS', value: 'AI Tools' },
  { label: 'DEVTOOLS', value: 'DevTools' },
  { label: 'SAAS', value: 'SaaS' },
  { label: 'EXTENSIONS', value: 'Browser Extensions' },
  { label: 'DESIGN', value: 'Design' },
];

interface DirectoryFeedProps {
  launches: ProductLaunch[];
  totalLaunches: number;
  isLoading: boolean;
  fetchError: string | null;
  isSupabaseConfigured: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: 'All' | LaunchCategory;
  onCategoryChange: (cat: 'All' | LaunchCategory) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  votedIds: string[];
  onUpvote: (id: string) => void;
  onShareLaunch: (launch: ProductLaunch) => void;
  onResetFilters: () => void;
  onOpenSubmit: (tier?: LaunchTier) => void;
  onOpenSupabaseModal: () => void;
}

export function DirectoryFeed({
  launches,
  totalLaunches,
  isLoading,
  fetchError,
  isSupabaseConfigured,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  sortBy,
  onSortChange,
  votedIds,
  onUpvote,
  onShareLaunch,
  onResetFilters,
  onOpenSubmit,
  onOpenSupabaseModal,
}: DirectoryFeedProps) {
  return (
    <section
      id="directory"
      className="mx-auto max-w-6xl border-t border-zinc-200 dark:border-zinc-800/80 px-4 py-12 sm:px-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
            LIVE LAUNCH LEADERBOARD
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Ranked December 2026 ships from solo builders. Upvote once per
            browser.
          </p>
        </div>

        <span className="font-mono text-xs font-semibold uppercase text-zinc-600 dark:text-zinc-400 tabular-nums">
          [ {launches.length} {launches.length === 1 ? 'SHIP' : 'SHIPS'} SHOWN ]
        </span>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter launches by category"
          className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#09090b] p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = selectedCategory === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(option.value)}
                className={`rounded px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#d1fe17] text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ships, @makers..."
              aria-label="Search launches"
              className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-8 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800/80 dark:bg-[#09090b] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#d1fe17]/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Sort launches"
            className="inline-flex items-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#09090b] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => onSortChange('trending')}
              className={`rounded px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                sortBy === 'trending'
                  ? 'bg-zinc-900 text-[#d1fe17] dark:bg-zinc-800'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              TOP UPVOTED
            </button>
            <button
              type="button"
              onClick={() => onSortChange('newest')}
              className={`rounded px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                sortBy === 'newest'
                  ? 'bg-zinc-900 text-[#d1fe17] dark:bg-zinc-800'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              JUST SHIPPED
            </button>
          </div>
        </div>
      </div>

      {/* Directory States */}
      {fetchError && (
        <div
          role="alert"
          className="mt-6 flex flex-col items-start justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-mono text-xs font-bold uppercase text-red-700 dark:text-red-300">
              ERROR QUERYING PUBLIC.LAUNCHES
            </p>
            <p className="mt-1 text-xs text-red-600 dark:text-red-200/80">
              {fetchError}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            className="rounded border border-red-400/40 bg-red-500/20 px-3.5 py-2 font-mono text-xs font-bold uppercase text-red-900 dark:text-white hover:bg-red-500/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            CHECK DB SETUP
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-24 animate-pulse rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90"
            />
          ))}
        </div>
      ) : !isSupabaseConfigured ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90 px-6 py-14 text-center">
          <p className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
            SUPABASE NOT CONNECTED YET
          </p>
          <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            Add{' '}
            <code className="font-mono text-xs text-[#4d6400] dark:text-[#d1fe17]">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="font-mono text-xs text-[#4d6400] dark:text-[#d1fe17]">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            in Settings → Secrets for all live visitors, or click below to
            connect in this browser.
          </p>
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            className="mt-5 rounded border border-[#d1fe17]/80 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors cursor-pointer"
          >
            SETUP SUPABASE DB
          </button>
        </div>
      ) : totalLaunches === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90 px-6 py-14 text-center">
          <p className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
            NO LAUNCHES SHIPPED YET
          </p>
          <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            The December 2026 sprint leaderboard is live. Be the first solo
            builder to ship onto the board.
          </p>
          <button
            type="button"
            onClick={() => onOpenSubmit('free')}
            className="mt-5 rounded border border-[#d1fe17]/80 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wide text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors cursor-pointer"
          >
            + BE THE FIRST TO SUBMIT
          </button>
        </div>
      ) : launches.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90 px-6 py-14 text-center">
          <p className="font-display text-base font-extrabold uppercase text-zinc-950 dark:text-white">
            NO MATCHING SHIPS FOUND
          </p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Clear your search query or switch back to ALL categories.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded border border-zinc-300 bg-zinc-100 px-4 py-2 font-mono text-xs font-bold uppercase text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer"
          >
            RESET FILTERS
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3">
          {launches.map((launch, index) => {
            const hasVoted = votedIds.includes(launch.id);
            const rankLabel = `#${String(index + 1).padStart(2, '0')}`;

            return (
              <article
                key={launch.id}
                className="group flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white/95 p-4 hover:border-zinc-900 dark:border-zinc-800/80 dark:bg-zinc-950/90 dark:backdrop-blur-md dark:hover:border-[#d1fe17]/50 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                  <span className="w-9 shrink-0 font-mono text-sm font-bold text-zinc-400 dark:text-zinc-500 tabular-nums group-hover:text-zinc-950 dark:group-hover:text-[#d1fe17] transition-colors">
                    {rankLabel}
                  </span>

                  <ProductIcon
                    name={launch.name}
                    tier={launch.tier}
                    category={launch.category}
                    size="md"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={getSafeExternalHref(launch.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-display text-base font-extrabold tracking-tight text-zinc-950 hover:text-[#4d6400] dark:text-white dark:hover:text-[#d1fe17] transition-colors"
                      >
                        <span>{launch.name}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-zinc-400 group-hover:text-[#4d6400] dark:text-zinc-500 dark:group-hover:text-[#d1fe17] transition-colors"
                          aria-hidden="true"
                        />
                      </a>

                      <span className="rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-700 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300">
                        {launch.category}
                      </span>

                      <span className="rounded border border-[#4d6400]/30 bg-[#d1fe17]/30 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-900 dark:border-[#d1fe17]/35 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17]">
                        SHIPPED
                      </span>

                      {launch.tier !== 'free' && (
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            launch.tier === 'hero'
                              ? 'border-[#4d6400]/30 bg-[#d1fe17]/40 text-zinc-950 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17]'
                              : 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/40 dark:text-amber-300'
                          }`}
                        >
                          {launch.tier === 'hero' ? 'HERO BOOSTER' : 'FEATURED'}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {launch.tagline}
                    </p>

                    <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-zinc-500">
                      <span>{launch.maker_handle}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(launch.created_at).toLocaleDateString(
                          'en-US',
                          {
                            month: 'short',
                            day: 'numeric',
                          }
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onShareLaunch(launch)}
                    className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-zinc-100 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-white transition-colors duration-150 whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>SHARE CARD</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpvote(launch.id)}
                    disabled={hasVoted}
                    aria-pressed={hasVoted}
                    title={
                      hasVoted
                        ? 'Already upvoted from this browser'
                        : 'Upvote launch'
                    }
                    aria-label={`Upvote ${launch.name}, current votes ${launch.upvotes}`}
                    className={`inline-flex min-w-[74px] items-center justify-center rounded border px-3 py-2 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${
                      hasVoted
                        ? 'border-[#4d6400]/50 bg-[#d1fe17]/35 text-zinc-950 dark:border-[#d1fe17]/60 dark:bg-[#d1fe17]/20 dark:text-[#d1fe17] cursor-default'
                        : 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-zinc-100 dark:hover:border-[#d1fe17]/60 dark:hover:text-[#d1fe17] cursor-pointer'
                    }`}
                  >
                    ▲ {launch.upvotes}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
