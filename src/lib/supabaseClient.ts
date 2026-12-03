import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { LaunchTier, NewLaunchInput, ProductLaunch } from '../types/launch';

const VOTED_IDS_KEY = 'shipradar_voted_launch_ids_v1';

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  source: 'server' | 'env' | 'none';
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
  source: 'env' | 'none';
} {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  )?.trim();

  if (envUrl && envKey && isValidSupabaseUrl(envUrl)) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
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

const BASE_LAUNCH_COLUMNS =
  'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at';
const LAUNCH_COLUMNS_WITH_SHIP_TYPE =
  'id, name, tagline, url, category, ship_type, maker_handle, tier, license_key, upvotes, approved, created_at';

function isMissingShipTypeColumnError(err: {
  code?: string;
  message?: string;
}): boolean {
  const msg = (err.message || '').toLowerCase();
  return (
    msg.includes('ship_type') &&
    (err.code === '42703' ||
      err.code === 'PGRST204' ||
      msg.includes('does not exist') ||
      msg.includes('schema cache'))
  );
}

export async function fetchApprovedLaunches(): Promise<ProductLaunch[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('launches')
    .select(LAUNCH_COLUMNS_WITH_SHIP_TYPE)
    .eq('approved', true)
    .order('upvotes', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingShipTypeColumnError(error)) {
      const fallback = await client
        .from('launches')
        .select(BASE_LAUNCH_COLUMNS)
        .eq('approved', true)
        .order('upvotes', { ascending: false })
        .order('created_at', { ascending: false });

      if (fallback.error) {
        throw new Error(
          fallback.error.message || 'Failed to fetch launches from Supabase.'
        );
      }
      return sortLaunchesByTierAndUpvotes(
        (fallback.data ?? []) as ProductLaunch[]
      );
    }
    throw new Error(error.message || 'Failed to fetch launches from Supabase.');
  }

  return sortLaunchesByTierAndUpvotes((data ?? []) as ProductLaunch[]);
}

export async function insertLaunch(
  input: NewLaunchInput
): Promise<ProductLaunch> {
  const client = getSupabaseClient();
  if (serverSupabaseActive || !client) {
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
    serverSupabaseActive = true;
    recordVotedLaunchId(payload.launch.id);
    return payload.launch;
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
      ship_type: input.ship_type.trim(),
      maker_handle: normalizedHandle,
      tier: input.tier,
      license_key: input.license_key,
      upvotes: 1,
      approved: true,
    })
    .select(LAUNCH_COLUMNS_WITH_SHIP_TYPE)
    .single();

  if (error) {
    if (isMissingShipTypeColumnError(error)) {
      throw new Error(
        "Supabase table 'public.launches' is missing the 'ship_type' column. Run supabase/launches_ship_type.sql in your Supabase SQL Editor."
      );
    }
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
