import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { renderLaunchCardWithAssets } from '../lib/renderLaunchCardPng';
import { buildShipRadarMarkdownBadge } from '../lib/urlUtils';
import { ProductLaunch } from '../types/launch';

interface ShareCardModalProps {
  launch: ProductLaunch | null;
  onClose: () => void;
}

export function ShareCardModal({ launch, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedType, setCopiedType] = useState<'post' | 'badge' | null>(null);

  useEffect(() => {
    if (!launch || !canvasRef.current) return;
    return renderLaunchCardWithAssets(canvasRef.current, launch);
  }, [launch]);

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
      <div className="w-full max-w-2xl rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090b] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <h2
              id="share-card-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
            >
              SHARE LAUNCH CARD
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              1200×630 dark-obsidian PNG generated via HTML5 Canvas.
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

        <div className="mt-5 overflow-hidden rounded border border-zinc-200 dark:border-zinc-800 bg-[#07080a]">
          <canvas
            ref={canvasRef}
            className="block h-auto w-full"
            aria-label={`${launch.name} shareable launch card preview`}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-4 py-2.5 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DOWNLOAD PNG</span>
          </button>

          <button
            type="button"
            onClick={() => copyText(shareText, 'post')}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] px-4 py-2.5 font-mono text-xs font-bold uppercase dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedType === 'post' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#4d6400] dark:text-[#d1fe17]" />
                <span>COPIED POST</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>COPY POST</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => copyText(markdownBadge, 'badge')}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] px-4 py-2.5 font-mono text-xs font-bold uppercase dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedType === 'badge' ? (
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

          <a
            href={tweetIntentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] px-4 py-2.5 font-mono text-xs font-bold uppercase dark:text-white dark:hover:border-[#d1fe17]/50 transition-colors whitespace-nowrap"
          >
            <span>POST ON X</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
