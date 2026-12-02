import { LaunchTier } from '../types/launch';

interface ProductIconProps {
  name: string;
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

export function ProductIcon({
  name,
  tier,
  category,
  size = 'md',
}: ProductIconProps) {
  const initials = getInitials(name);
  const sizeClasses =
    size === 'lg'
      ? 'h-12 w-12 rounded-lg text-base'
      : size === 'sm'
        ? 'h-9 w-9 rounded text-xs'
        : 'h-11 w-11 rounded-lg text-sm';

  return (
    <div
      aria-hidden="true"
      className={`shrink-0 flex items-center justify-center font-mono font-bold tracking-tight border select-none ${sizeClasses} ${getToneClasses(tier, category)}`}
    >
      {initials}
    </div>
  );
}
