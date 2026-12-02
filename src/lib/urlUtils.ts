export function normalizeAndValidateHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getSafeExternalHref(rawUrl: string): string {
  const safe = normalizeAndValidateHttpUrl(rawUrl);
  return safe ?? '#';
}

export function buildShipRadarMarkdownBadge(
  appName: string,
  appUrl: string
): string {
  const safeName = appName.replace(/[\[\]"()]/g, '').trim() || 'My App';
  const safeUrl = getSafeExternalHref(appUrl);
  const targetUrl = safeUrl === '#' ? 'https://shipradar.app' : safeUrl;
  return `[![Featured on ShipRadar](https://shipradar.app/badges/dec-2026-featured.svg)](${targetUrl} "${safeName} on ShipRadar")`;
}

export function getDisplayDomain(rawUrl: string): string {
  const safe = getSafeExternalHref(rawUrl);
  if (safe === '#') return '';
  try {
    return new URL(safe).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

