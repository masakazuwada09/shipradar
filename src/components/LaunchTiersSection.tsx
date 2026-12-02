import { Check } from 'lucide-react';
import { LAUNCH_TIERS } from '../config/payments';
import { LaunchTier } from '../types/launch';

interface LaunchTiersSectionProps {
  onSelectTier: (tier: LaunchTier) => void;
}

export function LaunchTiersSection({ onSelectTier }: LaunchTiersSectionProps) {
  return (
    <section
      id="launch-tiers"
      className="mx-auto max-w-6xl border-t border-zinc-200 dark:border-zinc-800/80 px-4 py-14 sm:px-6"
    >
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
          SPRINT LAUNCH TIERS
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Ship free onto the December 2026 leaderboard or unlock a one-time
          Featured Spot or Hero Booster pass before December 16.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {LAUNCH_TIERS.map((tier) => {
          const isFeatured = tier.id === 'featured';
          const isHero = tier.id === 'hero';

          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-lg border border-zinc-200 border-t-2 bg-white/95 p-6 transition-colors hover:border-zinc-900 dark:border-zinc-800/80 dark:bg-zinc-950/90 dark:backdrop-blur-md dark:hover:border-[#d1fe17]/50 ${
                isHero
                  ? 'border-t-[#4d6400] dark:border-t-[#d1fe17]'
                  : isFeatured
                    ? 'border-t-amber-500 dark:border-t-amber-400'
                    : 'border-t-zinc-400 dark:border-t-zinc-700'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white">
                    {tier.name}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {tier.cadence}
                  </span>
                </div>

                <p className="mt-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  {tier.audience}
                </p>

                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white tabular-nums">
                    {tier.priceLabel}
                  </span>
                  <span className="font-mono text-[11px] uppercase text-zinc-500">
                    {tier.id === 'free' ? 'no card needed' : 'one-time pass'}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {tier.description}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-zinc-200 dark:border-zinc-800/80 pt-5 text-sm text-zinc-700 dark:text-zinc-300">
                  {tier.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isHero
                            ? 'text-[#4d6400] dark:text-[#d1fe17]'
                            : isFeatured
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className={`mt-7 w-full rounded border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wide transition-colors duration-150 cursor-pointer ${
                  isHero
                    ? 'border-[#d1fe17]/80 dark:border-[#d1fe17]/60 bg-[#d1fe17] text-zinc-950 shadow-[0_0_20px_rgba(209,254,23,0.22)] hover:bg-[#dcff4d]'
                    : isFeatured
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
                      : 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:border-zinc-900 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-white dark:hover:border-[#d1fe17]/50'
                }`}
              >
                {tier.id === 'free'
                  ? '+ SUBMIT YOUR SHIP (FREE)'
                  : tier.id === 'featured'
                    ? '⚡ CLAIM FEATURED SPOT ($29)'
                    : '⚡ CLAIM HERO BOOSTER ($69)'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
