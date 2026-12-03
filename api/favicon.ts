const DOMAIN_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawDomain = (url.searchParams.get('domain') || '').trim().toLowerCase();

  if (!rawDomain || rawDomain.length > 253 || !DOMAIN_REGEX.test(rawDomain)) {
    return Response.json({ error: 'Invalid domain parameter.' }, { status: 400 });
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
      return new Response(null, { status: 404 });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > 524_288) {
      return new Response(null, { status: 404 });
    }

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
