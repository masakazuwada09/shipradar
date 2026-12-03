import 'dotenv/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const REVENUE_LEADERBOARD_URL =
  'https://www.ship-or-die.com/100k-hackathon/leaderboard';
const LEADERBOARD_CACHE_TTL_MS = 60_000;

const ALLOWED_CATEGORIES = new Set([
  'AI Tools',
  'DevTools',
  'SaaS',
  'Browser Extensions',
  'Design',
]);

const ALLOWED_TIERS = new Set(['free', 'featured', 'hero']);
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

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function getServerSupabaseClient(): SupabaseClient | null {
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

  const sig = `${url}::${key}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(url, key, {
    auth: { persistSession: false },
  });
  cachedSignature = sig;
  return cachedClient;
}

interface RevenueLeaderboardRow {
  rank: number;
  builder: string;
  avatarUrl: string | null;
  initial: string;
  revenueText: string;
  revenueAmount: number;
}

interface RevenueLeaderboardPayload {
  sourceUrl: string;
  shownCount: number;
  totalParticipants: number;
  entries: RevenueLeaderboardRow[];
  fetchedAt: string;
}

let cachedLeaderboard: {
  data: RevenueLeaderboardPayload;
  expiresAt: number;
} | null = null;

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function validateHttpsImageUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(decodeHtmlEntities(rawUrl.trim()));
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function parseRevenueLeaderboardHtml(html: string): RevenueLeaderboardPayload {
  const clean = html.replace(/<!--[\s\S]*?-->/g, '');
  const countMatch = clean.match(
    /([\d,]+)\s+of\s+([\d,]+)\s+participants shown/i
  );
  const shownCount = countMatch
    ? Number.parseInt(countMatch[1].replace(/,/g, ''), 10)
    : 0;
  const totalParticipants = countMatch
    ? Number.parseInt(countMatch[2].replace(/,/g, ''), 10)
    : 0;

  const listMatch =
    clean.match(/<ol[^>]*class="[^"]*rows[^"]*"[^>]*>([\s\S]*?)<\/ol>/i) ||
    clean.match(/<ol[^>]*>([\s\S]*?<strong>\$[\d,]+<\/strong>[\s\S]*?)<\/ol>/i);

  const entries: RevenueLeaderboardRow[] = [];
  if (listMatch) {
    const rowMatches = listMatch[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi);
    for (const rowMatch of rowMatches) {
      const rowHtml = rowMatch[1];

      const rankMatch =
        rowHtml.match(/<span[^>]*rank[^>]*>\s*(\d+)\s*<\/span>/i) ||
        rowHtml.match(/<span[^>]*>\s*(\d+)\s*<\/span>/i);
      const rank = rankMatch ? Number.parseInt(rankMatch[1], 10) : entries.length + 1;

      const personMatch = rowHtml.match(
        /<div[^>]*person[^>]*>([\s\S]*?)<\/div>/i
      );
      const personHtml = personMatch ? personMatch[1] : rowHtml;

      const imgMatch = personHtml.match(/<img[^>]*\ssrc="([^"]+)"/i);
      const avatarUrl = validateHttpsImageUrl(imgMatch?.[1]);

      const spanMatches = [...personHtml.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)];
      const rawName =
        spanMatches.length > 0
          ? spanMatches[spanMatches.length - 1][1]
          : 'Builder';
      const builder =
        decodeHtmlEntities(rawName.replace(/<[^>]+>/g, '')).trim() || 'Builder';

      const initialSpan = personHtml.match(
        /<span[^>]*initial[^>]*>([\s\S]*?)<\/span>/i
      );
      const rawInitial = initialSpan
        ? decodeHtmlEntities(initialSpan[1]).trim()
        : builder.charAt(0);
      const initial = (rawInitial || 'B').charAt(0).toUpperCase();

      const amountMatch =
        rowHtml.match(
          /<div[^>]*amount[^>]*>[\s\S]*?<strong>([\s\S]*?)<\/strong>/i
        ) || rowHtml.match(/<strong>(\$[\d,]+)<\/strong>/i);
      const revenueText = amountMatch
        ? decodeHtmlEntities(amountMatch[1].replace(/<[^>]+>/g, '')).trim()
        : '$0';
      const revenueAmount =
        Number.parseInt(revenueText.replace(/[^0-9]/g, ''), 10) || 0;

      entries.push({
        rank,
        builder,
        avatarUrl,
        initial,
        revenueText,
        revenueAmount,
      });
    }
  }

  return {
    sourceUrl: REVENUE_LEADERBOARD_URL,
    shownCount: shownCount || entries.length,
    totalParticipants: totalParticipants || entries.length,
    entries,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchLiveRevenueLeaderboard(
  forceRefresh = false
): Promise<RevenueLeaderboardPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedLeaderboard && cachedLeaderboard.expiresAt > now) {
    return cachedLeaderboard.data;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(REVENUE_LEADERBOARD_URL, {
      headers: {
        'User-Agent': 'ShipRadar/1.0 (+https://www.ship-or-die.com)',
        Accept: 'text/html',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Upstream leaderboard returned HTTP ${response.status}`);
    }

    const html = await response.text();
    const parsed = parseRevenueLeaderboardHtml(html);
    if (parsed.entries.length === 0) {
      throw new Error('No revenue leaderboard rows found in upstream page.');
    }

    cachedLeaderboard = {
      data: parsed,
      expiresAt: now + LEADERBOARD_CACHE_TTL_MS,
    };
    return parsed;
  } catch (err) {
    if (cachedLeaderboard) {
      return cachedLeaderboard.data;
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/revenue-leaderboard', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    try {
      const payload = await fetchLiveRevenueLeaderboard(forceRefresh);
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to fetch revenue leaderboard.',
      });
    }
  });

  const BASE_LAUNCH_COLUMNS =
    'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at';
  const LAUNCH_COLUMNS_WITH_SHIP_TYPE =
    'id, name, tagline, url, category, ship_type, maker_handle, tier, license_key, upvotes, approved, created_at';

  const isMissingShipTypeColumnError = (err: {
    code?: string;
    message?: string;
  }) => {
    const msg = (err.message || '').toLowerCase();
    return (
      msg.includes('ship_type') &&
      (err.code === '42703' ||
        err.code === 'PGRST204' ||
        msg.includes('does not exist') ||
        msg.includes('schema cache'))
    );
  };

  app.get('/api/launches', async (_req: Request, res: Response) => {
    const client = getServerSupabaseClient();
    if (!client) {
      res.json({ configured: false, launches: [] });
      return;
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
          res.status(502).json({
            configured: true,
            error:
              fallback.error.message ||
              'Failed to fetch launches from Supabase.',
          });
          return;
        }
        res.json({ configured: true, launches: fallback.data ?? [] });
        return;
      }

      res.status(502).json({
        configured: true,
        error: error.message || 'Failed to fetch launches from Supabase.',
      });
      return;
    }

    res.json({ configured: true, launches: data ?? [] });
  });

  app.post('/api/launches', async (req: Request, res: Response) => {
    const client = getServerSupabaseClient();
    if (!client) {
      res.status(503).json({
        error: 'Supabase server environment variables are not configured.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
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
      res.status(400).json({ error: 'Please enter a valid app name.' });
      return;
    }
    if (tagline.length < 8 || tagline.length > 140) {
      res
        .status(400)
        .json({ error: 'Tagline must be between 8 and 140 characters.' });
      return;
    }
    const validatedUrl = normalizeAndValidateHttpUrl(rawUrl);
    if (!validatedUrl) {
      res.status(400).json({ error: 'Please enter a valid https:// URL.' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Invalid launch category.' });
      return;
    }
    if (shipType.length < 2 || shipType.length > 60) {
      res.status(400).json({
        error:
          'Please enter what the ship is (e.g. Hackathon, Startup, 2-60 characters).',
      });
      return;
    }
    if (!rawHandle || rawHandle.length > 60) {
      res.status(400).json({ error: 'Please enter a valid Maker X handle.' });
      return;
    }
    if (!ALLOWED_TIERS.has(tier)) {
      res.status(400).json({ error: 'Invalid listing tier.' });
      return;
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
        res.status(502).json({
          error:
            "Supabase table 'public.launches' is missing the 'ship_type' column. Run supabase/launches_ship_type.sql in your Supabase SQL Editor.",
        });
        return;
      }
      res.status(502).json({
        error: error.message || 'Failed to submit launch to Supabase.',
      });
      return;
    }

    res.status(201).json({ launch: data });
  });

  app.post('/api/launches/:id/upvote', async (req: Request, res: Response) => {
    const client = getServerSupabaseClient();
    if (!client) {
      res.status(503).json({
        error: 'Supabase server environment variables are not configured.',
      });
      return;
    }

    const launchId = String(req.params.id || '').trim();
    if (!UUID_REGEX.test(launchId)) {
      res.status(400).json({ error: 'Invalid launch identifier.' });
      return;
    }

    const { error } = await client.rpc('increment_upvote', {
      launch_id: launchId,
    });

    if (error) {
      res.status(502).json({
        error: error.message || 'Failed to record upvote.',
      });
      return;
    }

    res.json({ ok: true });
  });

  app.get('/api/favicon', async (req: Request, res: Response) => {
    const rawDomain = String(req.query.domain || '').trim().toLowerCase();
    const DOMAIN_REGEX =
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

    if (!rawDomain || rawDomain.length > 253 || !DOMAIN_REGEX.test(rawDomain)) {
      res.status(400).json({ error: 'Invalid domain parameter.' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(rawDomain)}&sz=128`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        res.status(404).end();
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > 524_288) {
        res.status(404).end();
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(Buffer.from(arrayBuffer));
    } catch {
      res.status(404).end();
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShipRadar server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShipRadar server:', err);
  process.exit(1);
});
