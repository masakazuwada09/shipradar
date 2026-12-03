import {
  ArrowUpRight,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RevenueLeaderboardEntry,
  RevenueLeaderboardResponse,
} from '../types/launch';

const SOURCE_URL = 'https://www.ship-or-die.com/100k-hackathon/leaderboard';
const DEFAULT_VISIBLE_COUNT = 15;

function BuilderAvatar({
  entry,
  size = 'sm',
}: {
  entry: RevenueLeaderboardEntry;
  size?: 'sm' | 'md';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = size === 'md' ? 'h-10 w-10 text-sm' : 'h-8 w-8 text-xs';

  if (entry.avatarUrl && !imgFailed) {
    return (
      <img
        src={entry.avatarUrl}
        alt={`${entry.builder} avatar`}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-zinc-200 dark:border-zinc-700 object-cover bg-zinc-100 dark:bg-zinc-900`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100 font-mono font-bold uppercase text-zinc-700 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-[#d1fe17]`}
    >
      {entry.initial}
    </span>
  );
}

export function RevenueLeaderboard() {
  const [data, setData] = useState<RevenueLeaderboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const loadLeaderboard = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const endpoint = forceRefresh
        ? '/api/revenue-leaderboard?refresh=1'
        : '/api/revenue-leaderboard';
      const res = await fetch(endpoint, {
        headers: { Accept: 'application/json' },
      });
      const payload = (await res.json().catch(() => ({}))) as
        | RevenueLeaderboardResponse
        | { error?: unknown };

      if (!res.ok || !('entries' in payload)) {
        const rawErr = 'error' in payload ? payload.error : null;
        const message =
          typeof rawErr === 'string' && rawErr.trim()
            ? rawErr
            : typeof rawErr === 'object' &&
                rawErr !== null &&
                'message' in rawErr &&
                typeof (rawErr as { message?: unknown }).message === 'string'
              ? (rawErr as { message: string }).message
              : `Unable to load revenue leaderboard (HTTP ${res.status}).`;
        throw new Error(message);
      }

      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load revenue leaderboard.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard(false);
  }, [loadLeaderboard]);

  const entries = data?.entries ?? [];
  const topThree = useMemo(() => entries.slice(0, 3), [entries]);
  const maxRevenue = entries[0]?.revenueAmount || 1;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (entry) =>
        entry.builder.toLowerCase().includes(q) ||
        String(entry.rank).padStart(2, '0').includes(q)
    );
  }, [entries, searchQuery]);

  const visibleEntries = useMemo(() => {
    if (searchQuery.trim() || showAll) {
      return filteredEntries;
    }
    return filteredEntries.slice(0, DEFAULT_VISIBLE_COUNT);
  }, [filteredEntries, searchQuery, showAll]);

  return (
    <section
      id="revenue-leaderboard"
      className="mx-auto max-w-6xl border-t border-zinc-200 dark:border-zinc-800/80 px-4 py-12 sm:px-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
              TOP REVENUE LEADERBOARD
            </h2>
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-[#4d6400]/30 bg-[#d1fe17]/30 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-900 hover:bg-[#d1fe17]/50 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17] dark:hover:bg-[#d1fe17]/20 transition-colors"
            >
              <span>SHIP-OR-DIE LIVE</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Live contest revenue standings from Ship or Die. Final prizes go to
            the top 12 eligible builders with the highest verified profit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data && (
            <span className="font-mono text-xs font-semibold uppercase text-zinc-600 dark:text-zinc-400 tabular-nums">
              [ {data.shownCount} OF {data.totalParticipants.toLocaleString()}{' '}
              PARTICIPANTS ]
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadLeaderboard(true)}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh revenue leaderboard"
            className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-800 hover:border-zinc-900 dark:border-zinc-800 dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-[#d1fe17]/60 dark:hover:text-[#d1fe17] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'SYNCING' : 'REFRESH'}</span>
          </button>
        </div>
      </div>

      {/* Top 3 Revenue Leaders Podium */}
      {!isLoading && !error && topThree.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {topThree.map((entry, idx) => {
            const isFirst = idx === 0;
            const rankBadge = `#${String(entry.rank).padStart(2, '0')}`;

            return (
              <div
                key={`${entry.rank}-${entry.builder}`}
                className={`rounded-lg border border-zinc-200 border-t-2 bg-white/95 p-5 dark:border-zinc-800/80 dark:bg-zinc-950/90 ${
                  isFirst
                    ? 'border-t-[#4d6400] dark:border-t-[#d1fe17]'
                    : idx === 1
                      ? 'border-t-amber-500 dark:border-t-amber-400'
                      : 'border-t-zinc-400 dark:border-t-zinc-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                      isFirst
                        ? 'border-[#4d6400]/30 bg-[#d1fe17]/35 text-zinc-950 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17]'
                        : idx === 1
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/40 dark:text-amber-300'
                          : 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                    <span>{rankBadge} LEADER</span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase text-zinc-500">
                    REVENUE
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <BuilderAvatar entry={entry} size="md" />
                    <span className="font-display text-base font-extrabold tracking-tight text-zinc-950 dark:text-white truncate">
                      {entry.builder}
                    </span>
                  </div>
                  <span className="font-mono text-xl font-extrabold text-[#4d6400] dark:text-[#d1fe17] tabular-nums shrink-0">
                    {entry.revenueText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Search Bar */}
      {!isLoading && !error && entries.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search builders or rank..."
              aria-label="Search revenue leaderboard builders"
              className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-8 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800/80 dark:bg-[#09090b] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#d1fe17]/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear builder search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
            Showing {visibleEntries.length} of {filteredEntries.length} ranked
            builders
          </span>
        </div>
      )}

      {/* Loading / Error / Table States */}
      {isLoading ? (
        <div className="mt-6 space-y-2.5">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-6 flex flex-col items-start justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-mono text-xs font-bold uppercase text-red-700 dark:text-red-300">
              UNABLE TO FETCH REVENUE LEADERBOARD
            </p>
            <p className="mt-1 text-xs text-red-600 dark:text-red-200/80">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadLeaderboard(true)}
            className="rounded border border-red-400/40 bg-red-500/20 px-3.5 py-2 font-mono text-xs font-bold uppercase text-red-900 dark:text-white hover:bg-red-500/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            RETRY
          </button>
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="mt-6 rounded-lg border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/90 px-6 py-10 text-center">
          <p className="font-display text-base font-extrabold uppercase text-zinc-950 dark:text-white">
            NO MATCHING BUILDERS FOUND
          </p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Clear your search query to view all top revenue builders.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-white/95 dark:border-zinc-800/80 dark:bg-zinc-950/90">
          <div className="grid grid-cols-[64px_1fr_auto] items-center gap-3 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#09090b] px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            <span>RANK</span>
            <span>BUILDER</span>
            <span className="text-right">CONTEST REVENUE</span>
          </div>

          <ol className="divide-y divide-zinc-200/80 dark:divide-zinc-800/70">
            {visibleEntries.map((entry) => {
              const rankText = String(entry.rank).padStart(2, '0');
              const isTopThree = entry.rank <= 3;
              const isPrizeEligible = entry.rank <= 12;
              const barPct = Math.max(
                4,
                Math.round((entry.revenueAmount / maxRevenue) * 100)
              );

              return (
                <li
                  key={`${entry.rank}-${entry.builder}`}
                  className="grid grid-cols-[64px_1fr_auto] items-center gap-3 px-4 py-3 hover:bg-zinc-50/90 dark:hover:bg-zinc-900/50 transition-colors"
                >
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      isTopThree
                        ? 'text-[#4d6400] dark:text-[#d1fe17]'
                        : isPrizeEligible
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {rankText}
                  </span>

                  <div className="flex min-w-0 items-center gap-3">
                    <BuilderAvatar entry={entry} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-sm font-bold text-zinc-950 dark:text-white">
                          {entry.builder}
                        </span>
                        {entry.rank <= 12 && (
                          <span className="hidden sm:inline-flex rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-600 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-400">
                            TOP 12 PRIZE ZONE
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 hidden h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800/80 sm:block">
                        <div
                          className={`h-full rounded-full ${
                            isTopThree
                              ? 'bg-[#4d6400] dark:bg-[#d1fe17]'
                              : 'bg-zinc-400 dark:bg-zinc-600'
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <span className="font-mono text-sm font-extrabold text-zinc-950 dark:text-white tabular-nums text-right">
                    {entry.revenueText}
                  </span>
                </li>
              );
            })}
          </ol>

          {!searchQuery.trim() && filteredEntries.length > DEFAULT_VISIBLE_COUNT && (
            <div className="flex items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#09090b] px-4 py-3">
              <span className="font-mono text-[11px] text-zinc-500">
                Source:{' '}
                <a
                  href={SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-zinc-400 dark:decoration-zinc-700 underline-offset-4 hover:text-zinc-900 dark:hover:text-[#d1fe17]"
                >
                  ship-or-die.com/100k-hackathon/leaderboard
                </a>
              </span>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="rounded border border-zinc-300 bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-white dark:hover:border-[#d1fe17]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {showAll
                  ? `SHOW TOP ${DEFAULT_VISIBLE_COUNT}`
                  : `VIEW ALL ${filteredEntries.length} BUILDERS`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
