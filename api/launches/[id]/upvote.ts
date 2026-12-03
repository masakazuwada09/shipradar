import { createClient } from '@supabase/supabase-js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export async function POST(request: Request): Promise<Response> {
  const urlEnv = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const keyEnv = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!urlEnv || !keyEnv || !isValidSupabaseUrl(urlEnv)) {
    return Response.json(
      { error: 'Supabase server environment variables are not configured.' },
      { status: 503 }
    );
  }

  const reqUrl = new URL(request.url);
  const parts = reqUrl.pathname.split('/').filter(Boolean);
  const launchId = (parts[parts.length - 2] || '').trim();

  if (!UUID_REGEX.test(launchId)) {
    return Response.json(
      { error: 'Invalid launch identifier.' },
      { status: 400 }
    );
  }

  const client = createClient(urlEnv, keyEnv, {
    auth: { persistSession: false },
  });

  const { error } = await client.rpc('increment_upvote', {
    launch_id: launchId,
  });

  if (error) {
    return Response.json(
      { error: error.message || 'Failed to record upvote.' },
      { status: 502 }
    );
  }

  return Response.json({ ok: true });
}
