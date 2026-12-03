import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  POLAR_FEATURED_CHECKOUT_URL,
  POLAR_HERO_CHECKOUT_URL,
} from '../config/payments';
import { savePendingPolarLaunch } from '../lib/polarPendingLaunch';
import {
  drawLaunchCardToCanvas,
  FREE_CARD_THEMES,
  loadLaunchCardAssets,
  SHARE_CARD_DESIGNS,
  SHARE_CARD_THEMES,
  ShareCardAssets,
  ShareCardDesignId,
  ShareCardThemeId,
} from '../lib/renderLaunchCardPng';
import { buildShipRadarMarkdownBadge } from '../lib/urlUtils';
import { LaunchCategory, ProductLaunch } from '../types/launch';

interface ShareCardModalProps {
  launch: ProductLaunch | null;
  onClose: () => void;
}

export function ShareCardModal({ launch, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<ShareCardAssets>({});
  const [copiedType, setCopiedType] = useState<'post' | 'badge' | null>(null);
  const [cardTheme, setCardTheme] = useState<ShareCardThemeId>('obsidian');
  const [cardDesign, setCardDesign] = useState<ShareCardDesignId>('preview');
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [showMoreThemes, setShowMoreThemes] = useState<boolean>(false);
  const styleRef = useRef({
    theme: cardTheme,
    design: cardDesign,
    showPreview,
  });
  styleRef.current = { theme: cardTheme, design: cardDesign, showPreview };

  const isPaidTier =
    launch?.tier === 'featured' || launch?.tier === 'hero';

  // Reset sensible defaults when opening a launch card and fetch assets once per launch
  useEffect(() => {
    if (!launch) return;
    assetsRef.current = {};
    const defaultTheme: ShareCardThemeId =
      launch.tier === 'featured' ? 'amber' : 'obsidian';
    const defaultDesign: ShareCardDesignId = isPaidTier ? 'spotlight' : 'preview';
    setCardTheme(defaultTheme);
    setCardDesign(defaultDesign);
    setShowPreview(true);
    setShowMoreThemes(false);
    styleRef.current = {
      theme: defaultTheme,
      design: defaultDesign,
      showPreview: true,
    };

    return loadLaunchCardAssets(launch, (loaded) => {
      assetsRef.current = loaded;
      if (canvasRef.current) {
        drawLaunchCardToCanvas(
          canvasRef.current,
          launch,
          loaded,
          styleRef.current
        );
      }
    });
  }, [launch, isPaidTier]);

  // Instant redraw when paid theme or design controls change
  useEffect(() => {
    if (!launch || !canvasRef.current) return;
    drawLaunchCardToCanvas(canvasRef.current, launch, assetsRef.current, {
      theme: cardTheme,
      design: cardDesign,
      showPreview,
    });
  }, [launch, cardTheme, cardDesign, showPreview]);

  useEffect(() => {
    if (!launch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showMoreThemes) {
          setShowMoreThemes(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [launch, showMoreThemes, onClose]);

  if (!launch) return null;

  const shareText = `Just shipped ${launch.name} in the Dec 2026 Sprint on ShipRadar!\n\n"${launch.tagline}"\n\nBuilt by ${launch.maker_handle} · ▲ ${launch.upvotes}\n${launch.url}`;
  const markdownBadge = buildShipRadarMarkdownBadge(launch.name, launch.url);
  const tweetIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const slug = launch.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.download = `${slug || 'shipradar'}-dec2026-card.png`;
    link.href = dataUrl;
    link.click();
  };

  const copyText = async (text: string, type: 'post' | 'badge') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 dark:bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090b] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <h2
              id="share-card-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
            >
              SHARE LAUNCH CARD
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              1200×630 export-ready PNG card.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card modal"
            className="rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Single borderless card frame + right-side vertical icon-only action toolbar */}
        <div className="mt-5 flex items-center gap-3">
          <div className="min-w-0 flex-1 overflow-hidden rounded-lg shadow-lg">
            <canvas
              ref={canvasRef}
              className="block h-auto w-full"
              aria-label={`${launch.name} shareable launch card preview`}
            />
          </div>

          <div className="flex shrink-0 flex-col items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              title="Download PNG"
              aria-label="Download PNG"
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => copyText(shareText, 'post')}
              title={copiedType === 'post' ? 'Copied post' : 'Copy post text'}
              aria-label={
                copiedType === 'post' ? 'Copied post' : 'Copy post text'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer"
            >
              {copiedType === 'post' ? (
                <Check
                  className="h-4 w-4 text-[#4d6400] dark:text-[#d1fe17]"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => copyText(markdownBadge, 'badge')}
              title={
                copiedType === 'badge'
                  ? 'Copied Markdown badge'
                  : 'Copy Markdown badge'
              }
              aria-label={
                copiedType === 'badge'
                  ? 'Copied Markdown badge'
                  : 'Copy Markdown badge'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer"
            >
              {copiedType === 'badge' ? (
                <Check
                  className="h-4 w-4 text-[#4d6400] dark:text-[#d1fe17]"
                  aria-hidden="true"
                />
              ) : (
                <Code2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <a
              href={tweetIntentUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Post on X"
              aria-label="Post on X"
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Paid Featured & Hero Theme + Design Controls */}
        {isPaidTier ? (
          <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-[#0d1015] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {launch.tier === 'hero'
                    ? 'HERO BOOSTER STUDIO'
                    : 'FEATURED CARD STUDIO'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => setShowPreview((prev) => !prev)}
                aria-pressed={showPreview}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                  showPreview
                    ? 'border-[#4d6400]/40 bg-[#d1fe17]/30 text-zinc-950 dark:border-[#d1fe17]/50 dark:bg-[#d1fe17]/15 dark:text-[#d1fe17]'
                    : 'border-zinc-300 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                {showPreview ? '✓ Site Preview On' : 'Site Preview Off'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Card Theme
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {SHARE_CARD_THEMES.map((theme) => {
                    const active = cardTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setCardTheme(theme.id)}
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-zinc-950 bg-white text-zinc-950 dark:border-[#d1fe17] dark:bg-[#09090b] dark:text-[#d1fe17]'
                            : 'border-zinc-200 bg-white/70 text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-600'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-3 w-3 shrink-0 rounded-sm border-2 ${theme.swatchClass}`}
                        />
                        <span className="truncate">{theme.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Card Design
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {SHARE_CARD_DESIGNS.map((design) => {
                    const active = cardDesign === design.id;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        onClick={() => setCardDesign(design.id)}
                        className={`rounded border px-2 py-1.5 font-mono text-[11px] font-semibold text-center transition-colors cursor-pointer ${
                          active
                            ? 'border-zinc-950 bg-white text-zinc-950 dark:border-[#d1fe17] dark:bg-[#09090b] dark:text-[#d1fe17]'
                            : 'border-zinc-200 bg-white/70 text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-600'
                        }`}
                      >
                        {design.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-[#0d1015]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Free Card Theme
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {FREE_CARD_THEMES.map((theme) => {
                    const active = cardTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setCardTheme(theme.id)}
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-zinc-950 bg-white text-zinc-950 dark:border-white dark:bg-[#09090b] dark:text-white'
                            : 'border-zinc-200 bg-white/70 text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-600'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-3 w-3 shrink-0 rounded-sm border ${theme.swatchClass}`}
                        />
                        <span className="truncate">{theme.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label
                className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer select-none whitespace-nowrap ${
                  showMoreThemes
                    ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:border-amber-400 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'border-zinc-200 bg-white/70 text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={showMoreThemes}
                  onChange={(e) => setShowMoreThemes(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-amber-500 cursor-pointer"
                />
                <Sparkles
                  className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>More Themes?</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Separate Upgrade Modal for More Themes */}
      {!isPaidTier && showMoreThemes && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-themes-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/60 dark:bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowMoreThemes(false);
          }}
        >
          <div className="w-full max-w-xl rounded-lg border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#09090b]">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>UNLOCK CARD STUDIO</span>
                </div>
                <h3
                  id="more-themes-title"
                  className="mt-1 font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
                >
                  UPGRADE FOR MORE THEMES &amp; DESIGNS
                </h3>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                  Upgrade{' '}
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    {launch.name}
                  </span>{' '}
                  via Polar.sh to unlock all 4 custom card themes, Spotlight
                  &amp; Radar designs, and preview toggle.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreThemes(false)}
                aria-label="Close upgrade modal"
                className="rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Featured ($9) Card */}
              <div className="flex flex-col justify-between rounded-lg border border-amber-500/45 bg-zinc-50 p-4 dark:border-amber-400/35 dark:bg-[#0d1015]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
                      ★ FEATURED
                    </span>
                    <span className="font-mono text-lg font-extrabold text-zinc-950 dark:text-white tabular-nums">
                      $9
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                    One-time Spotlight &amp; Card Studio unlock
                  </p>
                  <ul className="mt-3 space-y-2 border-t border-zinc-200 pt-3 text-xs text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span>4 custom card themes</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span>Spotlight &amp; Radar designs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span>Preview toggle + Pinned Spotlight</span>
                    </li>
                  </ul>
                </div>

                <a
                  href={POLAR_FEATURED_CHECKOUT_URL || 'https://polar.sh'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    savePendingPolarLaunch({
                      name: launch.name,
                      tagline: launch.tagline,
                      url: launch.url,
                      category: launch.category as LaunchCategory,
                      ship_type: launch.ship_type || 'Startup',
                      maker_handle: launch.maker_handle,
                      tier: 'featured',
                      license_key: null,
                    })
                  }
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded bg-amber-400 px-3.5 py-2.5 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-amber-300 transition-colors"
                >
                  <span>Pay via Polar.sh ($9)</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Hero Booster ($19) Card */}
              <div className="flex flex-col justify-between rounded-lg border border-[#4d6400]/45 bg-zinc-50 p-4 dark:border-[#d1fe17]/40 dark:bg-[#0d1015]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold uppercase text-[#4d6400] dark:text-[#d1fe17]">
                      ⚡ HERO BOOSTER
                    </span>
                    <span className="font-mono text-lg font-extrabold text-zinc-950 dark:text-white tabular-nums">
                      $19
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                    Top Hero placement &amp; full Card Studio
                  </p>
                  <ul className="mt-3 space-y-2 border-t border-zinc-200 pt-3 text-xs text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[#4d6400] dark:text-[#d1fe17]"
                        aria-hidden="true"
                      />
                      <span>4 custom card themes</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[#4d6400] dark:text-[#d1fe17]"
                        aria-hidden="true"
                      />
                      <span>Spotlight, Radar &amp; preview toggle</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[#4d6400] dark:text-[#d1fe17]"
                        aria-hidden="true"
                      />
                      <span>Priority #1 Hero + Featured Spotlight</span>
                    </li>
                  </ul>
                </div>

                <a
                  href={POLAR_HERO_CHECKOUT_URL || 'https://polar.sh'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    savePendingPolarLaunch({
                      name: launch.name,
                      tagline: launch.tagline,
                      url: launch.url,
                      category: launch.category as LaunchCategory,
                      ship_type: launch.ship_type || 'Startup',
                      maker_handle: launch.maker_handle,
                      tier: 'hero',
                      license_key: null,
                    })
                  }
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded bg-[#d1fe17] px-3.5 py-2.5 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-[#dcff4d] transition-colors"
                >
                  <span>Pay via Polar.sh ($19)</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
