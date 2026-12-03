import { createClient } from '@supabase/supabase-js';

const ALLOWED_CATEGORIES = new Set([
  'AI Tools',
  'DevTools',
  'SaaS',
  'Browser Extensions',
  'Design',
]);

const ALLOWED_TIERS = new Set(['free', 'featured', 'hero']);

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

function normalizeAndValidateHttpUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 500) return null;
  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function getServerSupabaseClient() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const key = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!url || !key || !isValidSupabaseUrl(url)) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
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

export async function GET(): Promise<Response> {
  const client = getServerSupabaseClient();
  if (!client) {
    return Response.json({ configured: false, launches: [] });
  }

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
        return Response.json(
          {
            configured: true,
            error:
              fallback.error.message ||
              'Failed to fetch launches from Supabase.',
          },
          { status: 502 }
        );
      }
      return Response.json({ configured: true, launches: fallback.data ?? [] });
    }

    return Response.json(
      {
        configured: true,
        error: error.message || 'Failed to fetch launches from Supabase.',
      },
      { status: 502 }
    );
  }

  return Response.json({ configured: true, launches: data ?? [] });
}

export async function POST(request: Request): Promise<Response> {
  const client = getServerSupabaseClient();
  if (!client) {
    return Response.json(
      { error: 'Supabase server environment variables are not configured.' },
      { status: 503 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const tagline = typeof body.tagline === 'string' ? body.tagline.trim() : '';
  const rawUrl = typeof body.url === 'string' ? body.url : '';
  const category = typeof body.category === 'string' ? body.category : '';
  const shipType =
    typeof body.ship_type === 'string' ? body.ship_type.trim() : '';
  const rawHandle =
    typeof body.maker_handle === 'string' ? body.maker_handle.trim() : '';
  const tier = typeof body.tier === 'string' ? body.tier : '';

  if (!name || name.length > 100) {
    return Response.json(
      { error: 'Please enter a valid app name.' },
      { status: 400 }
    );
  }
  if (tagline.length < 8 || tagline.length > 140) {
    return Response.json(
      { error: 'Tagline must be between 8 and 140 characters.' },
      { status: 400 }
    );
  }
  const validatedUrl = normalizeAndValidateHttpUrl(rawUrl);
  if (!validatedUrl) {
    return Response.json(
      { error: 'Please enter a valid https:// URL.' },
      { status: 400 }
    );
  }
  if (!ALLOWED_CATEGORIES.has(category)) {
    return Response.json(
      { error: 'Invalid launch category.' },
      { status: 400 }
    );
  }
  if (shipType.length < 2 || shipType.length > 60) {
    return Response.json(
      {
        error:
          'Please enter what the ship is (e.g. Hackathon, Startup, 2-60 characters).',
      },
      { status: 400 }
    );
  }
  if (!rawHandle || rawHandle.length > 60) {
    return Response.json(
      { error: 'Please enter a valid Maker X handle.' },
      { status: 400 }
    );
  }
  if (!ALLOWED_TIERS.has(tier)) {
    return Response.json({ error: 'Invalid listing tier.' }, { status: 400 });
  }

  const normalizedHandle = rawHandle.startsWith('@')
    ? rawHandle
    : `@${rawHandle}`;

  const { data, error } = await client
    .from('launches')
    .insert({
      name,
      tagline,
      url: validatedUrl,
      category,
      ship_type: shipType,
      maker_handle: normalizedHandle,
      tier,
      license_key: null,
      upvotes: 1,
      approved: true,
    })
    .select(LAUNCH_COLUMNS_WITH_SHIP_TYPE)
    .single();

  if (error) {
    if (isMissingShipTypeColumnError(error)) {
      return Response.json(
        {
          error:
            "Supabase table 'public.launches' is missing the 'ship_type' column. Run supabase/launches_ship_type.sql in your Supabase SQL Editor.",
        },
        { status: 502 }
      );
    }
    return Response.json(
      { error: error.message || 'Failed to submit launch to Supabase.' },
      { status: 502 }
    );
  }

  return Response.json({ launch: data }, { status: 201 });
}
