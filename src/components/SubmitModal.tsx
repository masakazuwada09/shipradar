import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  POLAR_FEATURED_CHECKOUT_URL,
  POLAR_HERO_CHECKOUT_URL,
} from '../config/payments';
import { savePendingPolarLaunch } from '../lib/polarPendingLaunch';
import {
  buildShipRadarMarkdownBadge,
  normalizeAndValidateHttpUrl,
} from '../lib/urlUtils';
import {
  LaunchCategory,
  LaunchTier,
  NewLaunchInput,
  ProductLaunch,
} from '../types/launch';

interface SubmitModalProps {
  isOpen: boolean;
  initialTier: LaunchTier;
  initialSubmittedLaunch?: ProductLaunch | null;
  confirmedCheckoutId?: string | null;
  onClose: () => void;
  onSubmitLaunch: (input: NewLaunchInput) => Promise<ProductLaunch>;
  onOpenShareCard: (launch: ProductLaunch) => void;
}

const SUBMIT_CATEGORIES: LaunchCategory[] = [
  'AI Tools',
  'DevTools',
  'SaaS',
  'Browser Extensions',
  'Design',
];

const SHIP_TYPE_PRESETS = [
  'Hackathon',
  'Startup',
  'Side Project',
  'Micro-SaaS',
  'AI Agent',
  'Open Source',
];

export function SubmitModal({
  isOpen,
  initialTier,
  initialSubmittedLaunch = null,
  confirmedCheckoutId = null,
  onClose,
  onSubmitLaunch,
  onOpenShareCard,
}: SubmitModalProps) {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [shipType, setShipType] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<LaunchCategory>('AI Tools');
  const [makerHandle, setMakerHandle] = useState('');
  const [tier, setTier] = useState<LaunchTier>(initialTier);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedLaunch, setSubmittedLaunch] = useState<ProductLaunch | null>(
    initialSubmittedLaunch
  );
  const [copiedBadge, setCopiedBadge] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTier(initialTier);
      setError(null);
      setSubmittedLaunch(initialSubmittedLaunch);
    }
  }, [isOpen, initialTier, initialSubmittedLaunch]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const trimmedName = name.trim();
  const trimmedTagline = tagline.trim();
  const trimmedShipType = shipType.trim();
  const validatedUrl = normalizeAndValidateHttpUrl(url);
  const trimmedHandle = makerHandle.trim();

  const missingFields: string[] = [];
  if (!trimmedName) missingFields.push('App Name');
  if (trimmedTagline.length < 8) missingFields.push('Tagline (8+ chars)');
  if (trimmedShipType.length < 2) missingFields.push('What is the ship');
  if (!validatedUrl) missingFields.push('Valid Website URL');
  if (!trimmedHandle) missingFields.push('Maker X Handle');

  const isFormReady = missingFields.length === 0;
  const isPaidTier = tier === 'featured' || tier === 'hero';
  const hasPaidReturn = Boolean(confirmedCheckoutId);

  const resetAndClose = () => {
    if (isSubmitting) return;
    setName('');
    setTagline('');
    setShipType('');
    setUrl('');
    setCategory('AI Tools');
    setMakerHandle('');
    setError(null);
    setSubmittedLaunch(null);
    setCopiedBadge(false);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isPaidTier && !hasPaidReturn) {
      return;
    }

    if (!trimmedName) {
      setError('Please enter your app name.');
      return;
    }
    if (trimmedTagline.length < 8) {
      setError('Please enter a tagline (at least 8 characters, max 140).');
      return;
    }
    if (trimmedShipType.length < 2 || trimmedShipType.length > 60) {
      setError(
        'Please enter what the ship is (e.g. Hackathon, Startup, 2-60 characters).'
      );
      return;
    }
    if (!validatedUrl) {
      setError('Please enter a valid https:// website URL.');
      return;
    }
    if (!trimmedHandle) {
      setError('Please enter your Maker X handle (e.g. @builder).');
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await onSubmitLaunch({
        name: trimmedName,
        tagline: trimmedTagline,
        url: validatedUrl,
        category,
        ship_type: trimmedShipType,
        maker_handle: trimmedHandle,
        tier,
        license_key: null,
      });

      setSubmittedLaunch(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to submit launch. Check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePolarCheckoutClick = () => {
    if (!isFormReady || !validatedUrl) return;
    savePendingPolarLaunch({
      name: trimmedName,
      tagline: trimmedTagline,
      url: validatedUrl,
      category,
      ship_type: trimmedShipType,
      maker_handle: trimmedHandle,
      tier,
      license_key: null,
    });
  };

  const handleCopyBadge = async () => {
    if (!submittedLaunch) return;
    const markdown = buildShipRadarMarkdownBadge(
      submittedLaunch.name,
      submittedLaunch.url
    );
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedBadge(true);
      setTimeout(() => setCopiedBadge(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const polarCheckoutUrl =
    tier === 'hero'
      ? POLAR_HERO_CHECKOUT_URL || 'https://polar.sh'
      : POLAR_FEATURED_CHECKOUT_URL || 'https://polar.sh';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 dark:bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090b] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <h2
              id="submit-modal-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
            >
              {submittedLaunch
                ? 'SHIPPED TO LIVE LEADERBOARD'
                : 'SUBMIT YOUR DEC 2026 SHIP'}
            </h2>
            <p className="mt-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              {submittedLaunch
                ? 'Live on ShipRadar now. Download your share card or copy your badge.'
                : 'Submit free in 15 seconds or pay via Polar.sh for Featured / Hero Spotlight.'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submittedLaunch ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-lg border border-[#7ea600]/50 bg-[#d1fe17]/20 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-extrabold text-zinc-950 dark:text-white">
                  {submittedLaunch.name}
                </span>
                <span className="font-mono text-xs font-bold uppercase text-[#4d6400] dark:text-[#d1fe17]">
                  {submittedLaunch.tier === 'hero'
                    ? 'HERO BOOSTER'
                    : submittedLaunch.tier === 'featured'
                      ? 'FEATURED'
                      : 'SHIPPED'}
                </span>
              </div>
              <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                {submittedLaunch.tagline}
              </p>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase text-zinc-700 dark:text-zinc-300">
                MARKDOWN &ldquo;FEATURED ON SHIPRADAR&rdquo; BADGE
              </label>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Drop this into your README or footer to share your December
                2026 sprint launch.
              </p>
              <div className="mt-2.5 rounded border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-[#0d1015] p-3 font-mono text-xs dark:text-zinc-200 break-all">
                {buildShipRadarMarkdownBadge(
                  submittedLaunch.name,
                  submittedLaunch.url
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyBadge}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] px-3.5 py-2 font-mono text-xs font-bold uppercase dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer"
              >
                {copiedBadge ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4d6400] dark:text-[#d1fe17]" />
                    <span>COPIED BADGE</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>COPY BADGE</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  const target = submittedLaunch;
                  resetAndClose();
                  onOpenShareCard(target);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] px-4 py-2 font-mono text-xs font-bold uppercase dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>DOWNLOAD PNG CARD</span>
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-5 py-2 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-[#dcff4d] transition-colors cursor-pointer"
              >
                VIEW LEADERBOARD
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {hasPaidReturn && (
              <div className="rounded border border-[#4d6400]/40 bg-[#d1fe17]/20 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 p-3.5">
                <p className="font-mono text-xs font-bold uppercase text-[#4d6400] dark:text-[#d1fe17]">
                  ✓ Polar.sh Payment Confirmed
                </p>
                <p className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">
                  Fill in your ship details below and publish straight to the
                  spotlight.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="app-name"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  App Name
                </label>
                <input
                  id="app-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. KestrelSQL"
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="app-category"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  Category
                </label>
                <select
                  id="app-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as LaunchCategory)
                  }
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:focus:border-[#d1fe17] focus:outline-none"
                >
                  {SUBMIT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="app-tagline"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  Tagline
                </label>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {tagline.length}/140
                </span>
              </div>
              <input
                id="app-tagline"
                type="text"
                required
                maxLength={140}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-line pitch describing what your app solves"
                className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="ship-type"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  What is the ship? (Hackathon, Startup, etc.)
                </label>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {shipType.length}/60
                </span>
              </div>
              <input
                id="ship-type"
                type="text"
                required
                maxLength={60}
                value={shipType}
                onChange={(e) => setShipType(e.target.value)}
                placeholder="e.g. Ship or Die Hackathon, Startup, Side Project..."
                className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {SHIP_TYPE_PRESETS.map((preset) => {
                  const selected =
                    trimmedShipType.toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setShipType(preset)}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#4d6400]/50 bg-[#d1fe17]/30 text-zinc-950 dark:border-[#d1fe17]/60 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17]'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="app-url"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  Website URL
                </label>
                <input
                  id="app-url"
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yourapp.com"
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="maker-handle"
                  className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
                >
                  Maker X Handle
                </label>
                <input
                  id="maker-handle"
                  type="text"
                  required
                  value={makerHandle}
                  onChange={(e) => setMakerHandle(e.target.value)}
                  placeholder="@yourhandle"
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
                />
              </div>
            </div>

            {/* Listing Tier Selector */}
            <div className="pt-1">
              <span className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300">
                Listing Tier
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    {
                      id: 'free',
                      label: 'STANDARD',
                      price: 'FREE',
                      note: 'Leaderboard feed',
                    },
                    {
                      id: 'featured',
                      label: 'FEATURED',
                      price: '$9',
                      note: 'Pinned Spotlight',
                    },
                    {
                      id: 'hero',
                      label: 'HERO BOOSTER',
                      price: '$19',
                      note: 'Top Hero + Spotlight',
                    },
                  ] as const
                ).map((option) => {
                  const selected = tier === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setTier(option.id);
                        setError(null);
                      }}
                      className={`flex flex-col items-start rounded border p-3 text-left transition-colors duration-150 cursor-pointer ${
                        selected
                          ? option.id === 'hero'
                            ? 'border-[#7ea600] bg-[#d1fe17]/20 dark:border-[#d1fe17] dark:bg-[#d1fe17]/15'
                            : option.id === 'featured'
                              ? 'border-amber-500 bg-amber-500/15 dark:border-amber-400 dark:bg-amber-500/15'
                              : 'border-zinc-900 bg-zinc-100 dark:border-zinc-400 dark:bg-zinc-900'
                          : 'border-zinc-200 bg-zinc-50 hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#0d1015] dark:hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1 font-mono">
                        <span className="text-[11px] font-bold text-zinc-950 dark:text-white">
                          {option.label}
                        </span>
                        <span className="text-xs font-bold text-[#4d6400] dark:text-[#d1fe17] tabular-nums">
                          {option.price}
                        </span>
                      </div>
                      <span className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                        {option.note}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pay-First Polar.sh Checkout Gate for Paid Tiers */}
            {isPaidTier && !hasPaidReturn && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 dark:bg-amber-500/[0.06] p-4 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-zinc-950 dark:text-white">
                      <Sparkles
                        className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span>
                        {tier === 'hero'
                          ? 'HERO BOOSTER PASS ($19)'
                          : 'FEATURED SPOT PASS ($9)'}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      Pay first via Polar.sh checkout. Your ship details above
                      will publish automatically upon checkout return.
                    </p>
                  </div>

                  {isFormReady ? (
                    <a
                      href={polarCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handlePolarCheckoutClick}
                      className="inline-flex items-center justify-center gap-1.5 rounded bg-amber-400 px-3.5 py-2 font-mono text-xs font-bold uppercase text-zinc-950 shadow-sm hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>
                        {tier === 'hero'
                          ? 'Pay via Polar.sh ($19)'
                          : 'Pay via Polar.sh ($9)'}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex items-center justify-center gap-1.5 rounded border border-zinc-300 bg-zinc-200/80 px-3.5 py-2 font-mono text-xs font-bold uppercase text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-500 whitespace-nowrap shrink-0 cursor-not-allowed"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {tier === 'hero'
                          ? 'Pay via Polar.sh ($19)'
                          : 'Pay via Polar.sh ($9)'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Live input readiness indicator */}
                <div
                  className={`flex items-start gap-2 rounded border px-3 py-2 font-mono text-[11px] ${
                    isFormReady
                      ? 'border-[#4d6400]/35 bg-[#d1fe17]/25 text-zinc-900 dark:border-[#d1fe17]/40 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17]'
                      : 'border-zinc-300/80 bg-white/75 text-zinc-600 dark:border-zinc-800 dark:bg-[#09090b]/80 dark:text-zinc-400'
                  }`}
                >
                  {isFormReady ? (
                    <>
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4d6400] dark:text-[#d1fe17]"
                        aria-hidden="true"
                      />
                      <span>
                        Inputs complete — click Pay via Polar.sh to continue.
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500"
                        aria-hidden="true"
                      />
                      <span>
                        Fill in remaining fields to unlock Polar.sh:{' '}
                        <strong className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {missingFields.join(', ')}
                        </strong>
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-200"
              >
                {error}
              </p>
            )}

            {/* Free tier or post-payment return action buttons only */}
            {(!isPaidTier || hasPaidReturn) && (
              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={resetAndClose}
                  disabled={isSubmitting}
                  className="rounded border border-zinc-300 bg-zinc-50 px-4 py-2 font-mono text-xs font-semibold uppercase text-zinc-700 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-5 py-2 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {isSubmitting
                      ? 'PUBLISHING...'
                      : hasPaidReturn
                        ? tier === 'hero'
                          ? '+ PUBLISH PAID HERO'
                          : '+ PUBLISH PAID FEATURED'
                        : '+ SUBMIT SHIP (FREE)'}
                  </span>
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
