/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DirectoryFeed } from './components/DirectoryFeed';
import { FeaturedSpotlight } from './components/FeaturedSpotlight';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LaunchTiersSection } from './components/LaunchTiersSection';
import { Navbar } from './components/Navbar';
import { PirateShipRadar } from './components/PirateShipRadar';
import { PrivacyModal } from './components/PrivacyModal';
import { RevenueLeaderboard } from './components/RevenueLeaderboard';
import { ShareCardModal } from './components/ShareCardModal';
import { SubmitModal } from './components/SubmitModal';
import {
  consumePendingPolarLaunch,
  isCheckoutIdProcessed,
  markCheckoutIdProcessed,
} from './lib/polarPendingLaunch';
import {
  getVotedLaunchIds,
  incrementUpvoteRpc,
  insertLaunch,
  loadLaunchesState,
  sortLaunchesByTierAndUpvotes,
} from './lib/supabaseClient';
import {
  LaunchCategory,
  LaunchTier,
  NewLaunchInput,
  ProductLaunch,
  SortOption,
} from './types/launch';

export default function App() {
  const [launches, setLaunches] = useState<ProductLaunch[]>([]);
  const [votedIds, setVotedIds] = useState<string[]>(() =>
    getVotedLaunchIds()
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | LaunchCategory
  >('All');
  const [sortBy, setSortBy] = useState<SortOption>('trending');

  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [submitInitialTier, setSubmitInitialTier] =
    useState<LaunchTier>('free');
  const [modalSubmittedLaunch, setModalSubmittedLaunch] =
    useState<ProductLaunch | null>(null);
  const [confirmedCheckoutId, setConfirmedCheckoutId] = useState<string | null>(
    null
  );
  const checkoutHandledRef = useRef(false);
  const [shareLaunchTarget, setShareLaunchTarget] =
    useState<ProductLaunch | null>(null);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('shipradar_theme_v2') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    try {
      window.localStorage.setItem(
        'shipradar_theme_v2',
        isDark ? 'dark' : 'light'
      );
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const loadLaunches = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const { launches: rows } = await loadLaunchesState();
      setLaunches(rows);
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : 'Failed to load launches from Supabase.'
      );
      setLaunches([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLaunches();
  }, [loadLaunches]);

  useEffect(() => {
    if (checkoutHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const rawCheckoutId = params.get('checkout_id')?.trim();
    if (!rawCheckoutId || rawCheckoutId === '{CHECKOUT_ID}') return;

    checkoutHandledRef.current = true;
    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    if (isCheckoutIdProcessed(rawCheckoutId)) return;

    const pendingDraft = consumePendingPolarLaunch();
    if (pendingDraft) {
      void insertLaunch(pendingDraft)
        .then((created) => {
          markCheckoutIdProcessed(rawCheckoutId);
          setLaunches((current) =>
            sortLaunchesByTierAndUpvotes([created, ...current])
          );
          setVotedIds(getVotedLaunchIds());
          setSubmitInitialTier(created.tier);
          setModalSubmittedLaunch(created);
          setIsSubmitOpen(true);
        })
        .catch(() => {
          setConfirmedCheckoutId(rawCheckoutId);
          setSubmitInitialTier(pendingDraft.tier);
          setIsSubmitOpen(true);
        });
    } else {
      setConfirmedCheckoutId(rawCheckoutId);
      setSubmitInitialTier('featured');
      setIsSubmitOpen(true);
    }
  }, []);

  const heroLaunches = useMemo(() => {
    return launches
      .filter((item) => item.tier === 'hero')
      .sort((a, b) => b.upvotes - a.upvotes);
  }, [launches]);

  const featuredLaunches = useMemo(() => {
    return launches
      .filter((item) => item.tier === 'hero' || item.tier === 'featured')
      .sort((a, b) => {
        if (a.tier === 'hero' && b.tier !== 'hero') return -1;
        if (b.tier === 'hero' && a.tier !== 'hero') return 1;
        return b.upvotes - a.upvotes;
      });
  }, [launches]);

  const totalUpvotes = useMemo(() => {
    return launches.reduce((sum, item) => sum + item.upvotes, 0);
  }, [launches]);

  const filteredDirectory = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = launches.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        item.tagline.toLowerCase().includes(query) ||
        item.maker_handle.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.ship_type ?? '').toLowerCase().includes(query)
      );
    });

    if (sortBy === 'newest') {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return sortLaunchesByTierAndUpvotes(filtered);
  }, [launches, searchQuery, selectedCategory, sortBy]);

  const handleOpenSubmit = (tier: LaunchTier = 'free') => {
    setSubmitInitialTier(tier);
    setIsSubmitOpen(true);
  };

  const handleUpvote = async (launchId: string) => {
    if (votedIds.includes(launchId)) return;

    const prevLaunches = launches;
    const prevVoted = votedIds;

    setVotedIds([...prevVoted, launchId]);
    setLaunches((current) =>
      sortLaunchesByTierAndUpvotes(
        current.map((item) =>
          item.id === launchId
            ? { ...item, upvotes: item.upvotes + 1 }
            : item
        )
      )
    );

    if (shareLaunchTarget && shareLaunchTarget.id === launchId) {
      setShareLaunchTarget({
        ...shareLaunchTarget,
        upvotes: shareLaunchTarget.upvotes + 1,
      });
    }

    try {
      const result = await incrementUpvoteRpc(launchId);
      setVotedIds(result.votedIds);
    } catch {
      setLaunches(prevLaunches);
      setVotedIds(prevVoted);
    }
  };

  const handleSubmitLaunch = async (
    input: NewLaunchInput
  ): Promise<ProductLaunch> => {
    const created = await insertLaunch(input);
    setLaunches((current) =>
      sortLaunchesByTierAndUpvotes([created, ...current])
    );
    setVotedIds(getVotedLaunchIds());
    return created;
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('trending');
  };

  return (
    <div className="min-h-screen text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenSubmit={handleOpenSubmit}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      <main className="flex-1">
        <div className="relative overflow-hidden border-b border-zinc-200 dark:border-zinc-800/80">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-44 z-0 h-[460px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(209,254,23,0.10),transparent)]"
          />

          <div className="absolute inset-0 z-0">
            <PirateShipRadar isDark={isDark} />
          </div>

          <HeroSection
            totalShips={launches.length}
            featuredSlotsCount={featuredLaunches.length}
            totalUpvotes={totalUpvotes}
            heroLaunches={heroLaunches}
            votedIds={votedIds}
            onUpvote={handleUpvote}
            onOpenSubmit={handleOpenSubmit}
            onShareLaunch={setShareLaunchTarget}
          />

          <FeaturedSpotlight
            featuredLaunches={featuredLaunches}
            votedIds={votedIds}
            isLoading={isLoading}
            onUpvote={handleUpvote}
            onShareLaunch={setShareLaunchTarget}
            onOpenSubmit={handleOpenSubmit}
          />
        </div>

        <DirectoryFeed
          launches={filteredDirectory}
          totalLaunches={launches.length}
          isLoading={isLoading}
          fetchError={fetchError}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          sortBy={sortBy}
          onSortChange={setSortBy}
          votedIds={votedIds}
          onUpvote={handleUpvote}
          onShareLaunch={setShareLaunchTarget}
          onResetFilters={handleResetFilters}
          onOpenSubmit={handleOpenSubmit}
        />

        <RevenueLeaderboard />

        <LaunchTiersSection onSelectTier={handleOpenSubmit} />
      </main>

      <Footer
        onOpenSubmit={handleOpenSubmit}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      <SubmitModal
        isOpen={isSubmitOpen}
        initialTier={submitInitialTier}
        initialSubmittedLaunch={modalSubmittedLaunch}
        confirmedCheckoutId={confirmedCheckoutId}
        onClose={() => {
          setIsSubmitOpen(false);
          setModalSubmittedLaunch(null);
          setConfirmedCheckoutId(null);
        }}
        onSubmitLaunch={async (input) => {
          const created = await handleSubmitLaunch(input);
          if (confirmedCheckoutId) {
            markCheckoutIdProcessed(confirmedCheckoutId);
            setConfirmedCheckoutId(null);
          }
          return created;
        }}
        onOpenShareCard={setShareLaunchTarget}
      />

      <ShareCardModal
        launch={shareLaunchTarget}
        onClose={() => setShareLaunchTarget(null)}
      />

      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />
    </div>
  );
}
