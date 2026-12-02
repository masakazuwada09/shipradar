import { ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyModal({ isOpen, onClose }: PrivacyModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 dark:bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090b] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="h-5 w-5 text-[#4d6400] dark:text-[#d1fe17]"
              aria-hidden="true"
            />
            <h2
              id="privacy-modal-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
            >
              PRIVACY NOTICE
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy notice"
            className="rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          <p>
            <strong className="font-semibold text-zinc-950 dark:text-white">
              Independent Directory:
            </strong>{' '}
            ShipRadar is an independent community launch directory for December
            2026 builders.
          </p>

          <p>
            <strong className="font-semibold text-zinc-950 dark:text-white">
              Ship or Die Traffic Verification:
            </strong>{' '}
            ShipRadar loads the privacy-friendly{' '}
            <code className="font-mono text-xs text-[#4d6400] dark:text-[#d1fe17]">
              ship-or-die.com/hackathon/verify.js
            </code>{' '}
            traffic verification script in the document head to verify aggregate
            traffic without behavioral ad tracking.
          </p>

          <p>
            <strong className="font-semibold text-zinc-950 dark:text-white">
              Supabase Directory Storage:
            </strong>{' '}
            Submitted product listings, upvote counts, and approval state are
            stored in Postgres via Supabase (
            <code className="font-mono text-xs text-[#4d6400] dark:text-[#d1fe17]">
              public.launches
            </code>
            ). Upvoted launch IDs and optional preview credentials are stored in
            your browser&rsquo;s{' '}
            <code className="font-mono text-xs text-[#4d6400] dark:text-[#d1fe17]">
              localStorage
            </code>{' '}
            so each browser can upvote a launch once.
          </p>

          <p>
            <strong className="font-semibold text-zinc-950 dark:text-white">
              Dodo Payments Checkout:
            </strong>{' '}
            Featured Spot ($29) and Hero Booster ($69) purchases are processed
            externally by Dodo Payments and validated via Dodo Payments&rsquo;
            license validation API.
          </p>
        </div>

        <div className="mt-6 flex justify-end border-t border-zinc-200 dark:border-zinc-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-4 py-2 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-[#dcff4d] transition-colors cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
