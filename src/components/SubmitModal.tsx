import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  DEV_TEST_KEYS,
  FEATURED_CHECKOUT_URL,
  HERO_CHECKOUT_URL,
} from '../config/payments';
import { validateDodoLicenseKey } from '../lib/dodoLicense';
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
  isSupabaseConfigured: boolean;
  onClose: () => void;
  onSubmitLaunch: (input: NewLaunchInput) => Promise<ProductLaunch>;
  onOpenShareCard: (launch: ProductLaunch) => void;
  onOpenSupabaseModal: () => void;
}

const SUBMIT_CATEGORIES: LaunchCategory[] = [
  'AI Tools',
  'DevTools',
  'SaaS',
  'Browser Extensions',
  'Design',
];

export function SubmitModal({
  isOpen,
  initialTier,
  isSupabaseConfigured,
  onClose,
  onSubmitLaunch,
  onOpenShareCard,
  onOpenSupabaseModal,
}: SubmitModalProps) {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<LaunchCategory>('AI Tools');
  const [makerHandle, setMakerHandle] = useState('');
  const [tier, setTier] = useState<LaunchTier>(initialTier);
  const [licenseKey, setLicenseKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedLaunch, setSubmittedLaunch] = useState<ProductLaunch | null>(
    null
  );
  const [copiedBadge, setCopiedBadge] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTier(initialTier);
      setError(null);
    }
  }, [isOpen, initialTier]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (isSubmitting) return;
    setName('');
    setTagline('');
    setUrl('');
    setCategory('AI Tools');
    setMakerHandle('');
    setLicenseKey('');
    setError(null);
    setSubmittedLaunch(null);
    setCopiedBadge(false);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured) {
      setError(
        'Connect your Supabase project first so your ship can be inserted into public.launches.'
      );
      return;
    }

    if (!name.trim()) {
      setError('Please enter your app name.');
      return;
    }
    if (!tagline.trim() || tagline.trim().length < 8) {
      setError('Please enter a tagline (at least 8 characters, max 140).');
      return;
    }

    const validatedUrl = normalizeAndValidateHttpUrl(url);
    if (!validatedUrl) {
      setError('Please enter a valid https:// website URL.');
      return;
    }

    if (!makerHandle.trim()) {
      setError('Please enter your Maker X handle (e.g. @builder).');
      return;
    }

    setIsSubmitting(true);

    try {
      let validatedLicenseKey: string | null = null;

      if (tier === 'featured' || tier === 'hero') {
        const validation = await validateDodoLicenseKey(licenseKey, tier);
        if (!validation.valid) {
          setError(
            validation.message || 'Invalid license key for selected tier.'
          );
          setIsSubmitting(false);
          return;
        }
        validatedLicenseKey = validation.normalizedKey;
      }

      const created = await onSubmitLaunch({
        name: name.trim(),
        tagline: tagline.trim(),
        url: validatedUrl,
        category,
        maker_handle: makerHandle.trim(),
        tier,
        license_key: validatedLicenseKey,
      });

      setSubmittedLaunch(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to submit launch. Check your Supabase connection.'
      );
    } finally {
      setIsSubmitting(false);
    }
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

  const checkoutUrl =
    tier === 'hero' ? HERO_CHECKOUT_URL : FEATURED_CHECKOUT_URL;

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
                ? 'Inserted into public.launches and live now.'
                : 'Submit free in 15 seconds or verify a Dodo Payments license key.'}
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
            {!isSupabaseConfigured && (
              <div className="flex items-center justify-between gap-3 rounded border border-amber-500/40 bg-amber-500/10 p-3.5">
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  Supabase is not connected yet. Connect your URL &amp; Anon Key
                  to publish.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onOpenSupabaseModal();
                  }}
                  className="rounded bg-amber-400 px-3 py-1.5 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  SETUP DB
                </button>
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
                      price: '$29',
                      note: 'Pinned Spotlight',
                    },
                    {
                      id: 'hero',
                      label: 'HERO BOOSTER',
                      price: '$69',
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

            {/* Dodo Payments Checkout & License Key Validation */}
            {tier !== 'free' && (
              <div className="rounded border border-amber-500/40 bg-amber-500/10 dark:bg-amber-500/[0.06] p-4 space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-xs font-bold uppercase text-zinc-950 dark:text-white">
                      {tier === 'hero'
                        ? 'HERO BOOSTER BUNDLE ($69)'
                        : 'FEATURED SPOT PASS ($29)'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                      Complete checkout via Dodo Payments, then validate your
                      license key below.
                    </p>
                  </div>
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded bg-amber-400 px-3 py-1.5 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>
                      {tier === 'hero'
                        ? 'Buy Hero Bundle ($69)'
                        : 'Buy Featured Pass ($29)'}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                <div>
                  <label
                    htmlFor="license-key"
                    className="flex items-center justify-between font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="inline-flex items-center gap-1">
                      <KeyRound className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      LICENSE KEY
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      Test:{' '}
                      {tier === 'hero'
                        ? DEV_TEST_KEYS.hero
                        : DEV_TEST_KEYS.featured}
                    </span>
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="license-key"
                      type="text"
                      value={licenseKey}
                      onChange={(e) => setLicenseKey(e.target.value)}
                      placeholder={
                        tier === 'hero'
                          ? DEV_TEST_KEYS.hero
                          : DEV_TEST_KEYS.featured
                      }
                      className="flex-1 rounded border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 dark:border-zinc-800 dark:bg-[#07080a] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLicenseKey(
                          tier === 'hero'
                            ? DEV_TEST_KEYS.hero
                            : DEV_TEST_KEYS.featured
                        )
                      }
                      className="rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-zinc-700 hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      USE TEST KEY
                    </button>
                  </div>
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
                    ? 'VALIDATING...'
                    : tier === 'free'
                      ? '+ SUBMIT SHIP (FREE)'
                      : tier === 'featured'
                        ? 'VALIDATE & PUBLISH FEATURED'
                        : 'VALIDATE & PUBLISH HERO'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
