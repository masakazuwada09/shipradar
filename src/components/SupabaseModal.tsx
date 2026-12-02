import { Check, Copy, Database, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  clearLocalSupabaseConfig,
  getSupabaseConfig,
  getSupabaseConfigStatus,
  saveLocalSupabaseConfig,
  SUPABASE_SETUP_SQL,
} from '../lib/supabaseClient';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigSaved: () => void;
}

export function SupabaseModal({
  isOpen,
  onClose,
  onConfigSaved,
}: SupabaseModalProps) {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [source, setSource] = useState<
    'server' | 'env' | 'localStorage' | 'none'
  >('none');
  const [error, setError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const status = getSupabaseConfigStatus();
    const cfg = getSupabaseConfig();
    setSource(status.source);
    if (cfg.source === 'localStorage') {
      setUrl(cfg.url);
      setAnonKey(cfg.anonKey);
    } else {
      setUrl('');
      setAnonKey('');
    }
    setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      saveLocalSupabaseConfig(url, anonKey);
      onConfigSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invalid Supabase configuration.'
      );
    }
  };

  const handleClear = () => {
    clearLocalSupabaseConfig();
    setUrl('');
    setAnonKey('');
    onConfigSaved();
    onClose();
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 dark:bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090b] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Database
              className="h-5 w-5 text-[#4d6400] dark:text-[#d1fe17]"
              aria-hidden="true"
            />
            <div>
              <h2
                id="supabase-modal-title"
                className="font-display text-lg font-extrabold uppercase tracking-tight text-zinc-950 dark:text-white"
              >
                CONNECT SUPABASE DB
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                {source === 'server'
                  ? 'Active via server Secrets (live for all visitors).'
                  : source === 'env'
                    ? 'Active via VITE_SUPABASE_URL environment variables.'
                    : source === 'localStorage'
                      ? 'Active in this browser via localStorage. Add Secrets for live visitors.'
                      : 'Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in Secrets for live, or save here for browser preview.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Supabase settings"
            className="rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="supabase-url"
              className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
            >
              Supabase Project URL
            </label>
            <input
              id="supabase-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-project-ref.supabase.co"
              className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="supabase-anon-key"
              className="block font-mono text-[11px] font-bold uppercase text-zinc-700 dark:text-zinc-300"
            >
              Supabase Anon Key (Public Browser Key)
            </label>
            <input
              id="supabase-anon-key"
              type="password"
              required
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="mt-1.5 w-full rounded border border-zinc-300 bg-zinc-50 px-3.5 py-2 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-[#d1fe17] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-200"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {source === 'localStorage' ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs font-semibold uppercase text-zinc-700 hover:border-red-500/40 hover:text-red-600 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-red-500/40 dark:hover:text-red-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>DISCONNECT KEY</span>
              </button>
            ) : (
              <span className="font-mono text-[11px] text-zinc-500">
                Stored locally in browser for preview testing.
              </span>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-zinc-300 bg-zinc-50 px-4 py-2 font-mono text-xs font-semibold uppercase text-zinc-700 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="rounded border border-[#4d6400]/30 dark:border-[#d1fe17]/60 bg-[#d1fe17] px-4 py-2 font-mono text-xs font-bold uppercase text-zinc-950 hover:bg-[#dcff4d] transition-colors cursor-pointer"
              >
                SAVE &amp; CONNECT
              </button>
            </div>
          </div>
        </form>

        <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase text-zinc-800 dark:text-zinc-200">
              REQUIRED POSTGRES SCHEMA &amp; RPC
            </span>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-zinc-700 hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-700 dark:bg-[#0d1015] dark:text-zinc-300 dark:hover:border-[#d1fe17]/50 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3 w-3 text-[#4d6400] dark:text-[#d1fe17]" />
                  <span>COPIED</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>COPY SQL</span>
                </>
              )}
            </button>
          </div>
          <pre className="mt-2.5 max-h-48 overflow-auto rounded border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-[#07080a] dark:text-zinc-300">
            {SUPABASE_SETUP_SQL}
          </pre>
        </div>
      </div>
    </div>
  );
}
