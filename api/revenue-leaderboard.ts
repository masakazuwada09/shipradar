const REVENUE_LEADERBOARD_URL =
  'https://www.ship-or-die.com/100k-hackathon/leaderboard';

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
      const rank = rankMatch
        ? Number.parseInt(rankMatch[1], 10)
        : entries.length + 1;

      const personMatch = rowHtml.match(
        /<div[^>]*person[^>]*>([\s\S]*?)<\/div>/i
      );
      const personHtml = personMatch ? personMatch[1] : rowHtml;

      const imgMatch = personHtml.match(/<img[^>]*\ssrc="([^"]+)"/i);
      const avatarUrl = validateHttpsImageUrl(imgMatch?.[1]);

      const spanMatches = [
        ...personHtml.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi),
      ];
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

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get('refresh') === '1';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const upstream = await fetch(REVENUE_LEADERBOARD_URL, {
      headers: {
        'User-Agent': 'ShipRadar/1.0 (+https://www.ship-or-die.com)',
        Accept: 'text/html',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      return Response.json(
        { error: `Upstream leaderboard returned HTTP ${upstream.status}` },
        { status: 502 }
      );
    }

    const html = await upstream.text();
    const parsed = parseRevenueLeaderboardHtml(html);
    if (parsed.entries.length === 0) {
      return Response.json(
        { error: 'No revenue leaderboard rows found in upstream page.' },
        { status: 502 }
      );
    }

    return Response.json(parsed, {
      headers: {
        'Cache-Control': forceRefresh
          ? 'no-store'
          : 'public, s-maxage=60, stale-while-revalidate=30',
      },
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to fetch revenue leaderboard.',
      },
      { status: 502 }
    );
  }
}
