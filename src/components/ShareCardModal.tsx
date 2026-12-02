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
  drawLaunchCardToCanvas,
  loadLaunchCardAssets,
  SHARE_CARD_DESIGNS,
  SHARE_CARD_THEMES,
  ShareCardAssets,
  ShareCardDesignId,
  ShareCardThemeId,
} from '../lib/renderLaunchCardPng';
import { buildShipRadarMarkdownBadge } from '../lib/urlUtils';
import { ProductLaunch } from '../types/launch';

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
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [launch, onClose]);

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
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-[#0d1015] sm:grid-cols-2 sm:items-center">
            <div>
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Free Card Theme
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {SHARE_CARD_THEMES.slice(0, 2).map((theme) => {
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

            <div className="flex items-start gap-2 rounded border border-amber-500/35 bg-amber-500/10 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-700 dark:border-amber-500/30 dark:bg-amber-500/[0.06] dark:text-zinc-300">
              <Sparkles
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>
                Featured ($9) &amp; Hero ($19) passes unlock 4 custom card
                themes, radar &amp; spotlight designs, and preview toggle.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
