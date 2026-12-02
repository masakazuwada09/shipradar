import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { LaunchTier, NewLaunchInput, ProductLaunch } from '../types/launch';

const LOCAL_URL_KEY = 'shipradar_supabase_url_v1';
const LOCAL_ANON_KEY = 'shipradar_supabase_anon_key_v1';
const VOTED_IDS_KEY = 'shipradar_voted_launch_ids_v1';

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  source: 'server' | 'env' | 'localStorage' | 'none';
  url: string;
}

let serverSupabaseActive = false;

const TIER_PRIORITY: Record<LaunchTier, number> = {
  hero: 0,
  featured: 1,
  free: 2,
};

function isValidSupabaseUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  source: 'env' | 'localStorage' | 'none';
} {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  )?.trim();

  if (envUrl && envKey && isValidSupabaseUrl(envUrl)) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const localUrl = window.localStorage.getItem(LOCAL_URL_KEY)?.trim() ?? '';
    const localKey = window.localStorage.getItem(LOCAL_ANON_KEY)?.trim() ?? '';
    if (localUrl && localKey && isValidSupabaseUrl(localUrl)) {
      return { url: localUrl, anonKey: localKey, source: 'localStorage' };
    }
  } catch {
    // Ignore storage read errors
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  if (serverSupabaseActive) {
    return {
      isConfigured: true,
      source: 'server',
      url: '',
    };
  }
  const cfg = getSupabaseConfig();
  return {
    isConfigured: cfg.source !== 'none',
    source: cfg.source,
    url: cfg.url,
  };
}

export function saveLocalSupabaseConfig(url: string, anonKey: string): void {
  if (!isValidSupabaseUrl(url)) {
    throw new Error('Supabase URL must be a valid https:// project URL.');
  }
  if (!anonKey.trim()) {
    throw new Error('Supabase Anon Key is required.');
  }
  window.localStorage.setItem(LOCAL_URL_KEY, url.trim());
  window.localStorage.setItem(LOCAL_ANON_KEY, anonKey.trim());
}

export function clearLocalSupabaseConfig(): void {
  window.localStorage.removeItem(LOCAL_URL_KEY);
  window.localStorage.removeItem(LOCAL_ANON_KEY);
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (cfg.source === 'none') {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }

  const sig = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false },
  });
  cachedSignature = sig;
  return cachedClient;
}

export function getVotedLaunchIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VOTED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function recordVotedLaunchId(launchId: string): string[] {
  const existing = getVotedLaunchIds();
  if (existing.includes(launchId)) return existing;
  const next = [...existing, launchId];
  try {
    window.localStorage.setItem(VOTED_IDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors gracefully
  }
  return next;
}

export function sortLaunchesByTierAndUpvotes(
  rows: ProductLaunch[]
): ProductLaunch[] {
  return [...rows].sort((a, b) => {
    const prioA = TIER_PRIORITY[a.tier] ?? 2;
    const prioB = TIER_PRIORITY[b.tier] ?? 2;
    if (prioA !== prioB) return prioA - prioB;
    if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
    return (
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  });
}

export async function loadLaunchesState(): Promise<{
  status: SupabaseConfigStatus;
  launches: ProductLaunch[];
}> {
  try {
    const res = await fetch('/api/launches', {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const payload = (await res.json()) as {
        configured?: boolean;
        launches?: ProductLaunch[];
        error?: string;
      };
      if (payload.configured) {
        serverSupabaseActive = true;
        return {
          status: { isConfigured: true, source: 'server', url: '' },
          launches: sortLaunchesByTierAndUpvotes(payload.launches ?? []),
        };
      }
      serverSupabaseActive = false;
    } else if (res.status >= 500) {
      const errPayload = (await res.json().catch(() => ({}))) as {
        configured?: boolean;
        error?: string;
      };
      if (errPayload.configured) {
        serverSupabaseActive = true;
        throw new Error(
          errPayload.error || 'Failed to fetch launches from Supabase.'
        );
      }
    }
  } catch (err) {
    if (serverSupabaseActive) {
      throw err;
    }
    serverSupabaseActive = false;
  }

  const clientStatus = getSupabaseConfigStatus();
  if (!clientStatus.isConfigured) {
    return { status: clientStatus, launches: [] };
  }

  const rows = await fetchApprovedLaunches();
  return { status: clientStatus, launches: rows };
}

export async function fetchApprovedLaunches(): Promise<ProductLaunch[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('launches')
    .select(
      'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at'
    )
    .eq('approved', true)
    .order('upvotes', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to fetch launches from Supabase.');
  }

  return sortLaunchesByTierAndUpvotes((data ?? []) as ProductLaunch[]);
}

export async function insertLaunch(
  input: NewLaunchInput
): Promise<ProductLaunch> {
  if (serverSupabaseActive) {
    const res = await fetch('/api/launches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      launch?: ProductLaunch;
      error?: string;
    };
    if (!res.ok || !payload.launch) {
      throw new Error(
        payload.error || 'Failed to submit launch to Supabase.'
      );
    }
    recordVotedLaunchId(payload.launch.id);
    return payload.launch;
  }

  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Connect your Supabase project first.'
    );
  }

  const normalizedHandle = input.maker_handle.trim().startsWith('@')
    ? input.maker_handle.trim()
    : `@${input.maker_handle.trim()}`;

  const { data, error } = await client
    .from('launches')
    .insert({
      name: input.name.trim(),
      tagline: input.tagline.trim(),
      url: input.url.trim(),
      category: input.category,
      maker_handle: normalizedHandle,
      tier: input.tier,
      license_key: input.license_key,
      upvotes: 1,
      approved: true,
    })
    .select(
      'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at'
    )
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to submit launch to Supabase.');
  }

  const created = data as ProductLaunch;
  recordVotedLaunchId(created.id);
  return created;
}

export async function incrementUpvoteRpc(
  launchId: string
): Promise<{ votedIds: string[] }> {
  const existing = getVotedLaunchIds();
  if (existing.includes(launchId)) {
    return { votedIds: existing };
  }

  if (serverSupabaseActive) {
    const res = await fetch(
      `/api/launches/${encodeURIComponent(launchId)}/upvote`,
      { method: 'POST' }
    );
    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(payload.error || 'Failed to record upvote.');
    }
    const updatedIds = recordVotedLaunchId(launchId);
    return { votedIds: updatedIds };
  }

  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await client.rpc('increment_upvote', {
    launch_id: launchId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to record upvote.');
  }

  const updatedIds = recordVotedLaunchId(launchId);
  return { votedIds: updatedIds };
}

export const SUPABASE_SETUP_SQL = `-- 1. Create public.launches table
create table if not exists public.launches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null,
  url text not null,
  category text not null,
  maker_handle text not null,
  tier text not null default 'free' check (tier in ('free', 'featured', 'hero')),
  license_key text,
  upvotes int not null default 0,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Enable RLS & public policies for directory read/submit
alter table public.launches enable row level security;

create policy "Public can view approved launches"
  on public.launches for select
  using (approved = true);

create policy "Public can submit launches"
  on public.launches for insert
  with check (approved = true);

-- 3. Atomic upvote RPC
create or replace function public.increment_upvote(launch_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.launches
  set upvotes = upvotes + 1
  where id = launch_id and approved = true;
end;
$$;`;
