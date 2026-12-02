import 'dotenv/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const DODO_LICENSE_VALIDATE_URL =
  'https://live.dodopayments.com/licenses/validate';
const DEV_TEST_KEYS = {
  featured: 'SHIP-FEAT-2026',
  hero: 'SHIP-HERO-2026',
} as const;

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

async function validateServerDodoLicense(
  rawKey: string,
  tier: 'featured' | 'hero'
): Promise<{ valid: boolean; normalizedKey: string; message?: string }> {
  const key = rawKey.trim();
  if (!key || key.length > 120) {
    return {
      valid: false,
      normalizedKey: '',
      message: 'Please enter a valid Dodo Payments license key or test key.',
    };
  }

  const upperKey = key.toUpperCase();
  if (upperKey === DEV_TEST_KEYS.hero) {
    return { valid: true, normalizedKey: upperKey };
  }
  if (upperKey === DEV_TEST_KEYS.featured) {
    if (tier === 'hero') {
      return {
        valid: false,
        normalizedKey: upperKey,
        message: `${DEV_TEST_KEYS.featured} is valid for Featured Spot ($9). Use ${DEV_TEST_KEYS.hero} for Launch Booster Hero.`,
      };
    }
    return { valid: true, normalizedKey: upperKey };
  }

  try {
    const response = await fetch(DODO_LICENSE_VALIDATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license_key: key }),
    });

    if (!response.ok) {
      return {
        valid: false,
        normalizedKey: key,
        message:
          'License key could not be verified. Check your key or use a dev test key.',
      };
    }

    const payload = (await response.json()) as {
      valid?: boolean;
      status?: string;
    };

    const isValid =
      payload.valid === true || payload.status?.toLowerCase() === 'active';

    if (!isValid) {
      return {
        valid: false,
        normalizedKey: key,
        message: 'This license key is inactive or invalid.',
      };
    }

    return { valid: true, normalizedKey: key };
  } catch {
    return {
      valid: false,
      normalizedKey: key,
      message:
        'Unable to reach Dodo Payments license validation. Check your network or use a dev test key.',
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/launches', async (_req: Request, res: Response) => {
    const client = getServerSupabaseClient();
    if (!client) {
      res.json({ configured: false, launches: [] });
      return;
    }

    const { data, error } = await client
      .from('launches')
      .select(
        'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at'
      )
      .eq('approved', true)
      .order('upvotes', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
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
    const rawHandle =
      typeof body.maker_handle === 'string' ? body.maker_handle.trim() : '';
    const tier = typeof body.tier === 'string' ? body.tier : '';
    const rawLicense =
      typeof body.license_key === 'string' ? body.license_key : '';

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
    if (!rawHandle || rawHandle.length > 60) {
      res.status(400).json({ error: 'Please enter a valid Maker X handle.' });
      return;
    }
    if (!ALLOWED_TIERS.has(tier)) {
      res.status(400).json({ error: 'Invalid listing tier.' });
      return;
    }

    let validatedLicenseKey: string | null = null;
    if (tier === 'featured' || tier === 'hero') {
      const check = await validateServerDodoLicense(rawLicense, tier);
      if (!check.valid) {
        res.status(400).json({
          error: check.message || 'Invalid license key for selected tier.',
        });
        return;
      }
      validatedLicenseKey = check.normalizedKey;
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
        maker_handle: normalizedHandle,
        tier,
        license_key: validatedLicenseKey,
        upvotes: 1,
        approved: true,
      })
      .select(
        'id, name, tagline, url, category, maker_handle, tier, license_key, upvotes, approved, created_at'
      )
      .single();

    if (error) {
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
