import { useEffect, useState } from 'react';
import { getSafeExternalHref } from '../lib/urlUtils';
import { LaunchTier } from '../types/launch';

interface ProductIconProps {
  name: string;
  url?: string;
  tier?: LaunchTier;
  category?: string;
  size?: 'sm' | 'md' | 'lg';
}

function getToneClasses(tier?: LaunchTier, category?: string): string {
  if (tier === 'hero') {
    return 'bg-[#d1fe17] text-zinc-950 border-[#4d6400]/40 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17] dark:border-[#d1fe17]/40';
  }
  if (tier === 'featured') {
    return 'bg-amber-500/15 text-amber-800 border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/40';
  }
  switch (category) {
    case 'AI Tools':
      return 'bg-zinc-900 text-[#d1fe17] border-zinc-800 dark:bg-[#d1fe17]/10 dark:text-[#d1fe17] dark:border-zinc-700';
    case 'DevTools':
      return 'bg-zinc-900 text-[#d1fe17] border-zinc-800 dark:border-zinc-700';
    case 'SaaS':
      return 'bg-zinc-900 text-zinc-100 border-zinc-800 dark:text-zinc-200 dark:border-zinc-700';
    case 'Browser Extensions':
      return 'bg-amber-500/15 text-amber-800 border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:border-zinc-700';
    case 'Design':
      return 'bg-zinc-900 text-rose-300 border-zinc-800 dark:border-zinc-700';
    default:
      return 'bg-zinc-900 text-zinc-100 border-zinc-800 dark:text-zinc-200';
  }
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  const clean = name.replace(/[^a-zA-Z0-9]/g, '');
  if (clean.length >= 2) {
    const caps = clean.match(/[A-Z]/g);
    if (caps && caps.length >= 2) {
      return `${caps[0]}${caps[1]}`;
    }
    return clean.slice(0, 2).toUpperCase();
  }
  return clean.slice(0, 1).toUpperCase() || 'SR';
}

function getFaviconUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const safe = getSafeExternalHref(rawUrl);
  if (safe === '#') return null;
  try {
    const parsed = new URL(safe);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch {
    return null;
  }
}

export function ProductIcon({
  name,
  url,
  tier,
  category,
  size = 'md',
}: ProductIconProps) {
  const faviconUrl = getFaviconUrl(url);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [faviconUrl]);

  const initials = getInitials(name);
  const iconSizeClasses =
    size === 'lg'
      ? 'h-16 w-16 rounded-xl text-lg'
      : size === 'sm'
        ? 'h-10 w-10 rounded-lg text-xs'
        : 'h-14 w-14 rounded-xl text-base';

  if (faviconUrl && !imgFailed) {
    return (
      <img
        src={faviconUrl}
        alt=""
        aria-hidden="true"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-contain select-none ${iconSizeClasses}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`shrink-0 flex items-center justify-center font-mono font-bold tracking-tight border select-none ${iconSizeClasses} ${getToneClasses(tier, category)}`}
    >
      {initials}
    </div>
  );
}
