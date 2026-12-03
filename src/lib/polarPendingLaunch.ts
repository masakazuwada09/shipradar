import { NewLaunchInput } from '../types/launch';

const PENDING_POLAR_KEY = 'shipradar_pending_polar_launch_v1';
const PROCESSED_CHECKOUTS_KEY = 'shipradar_processed_checkout_ids_v1';

export function savePendingPolarLaunch(draft: NewLaunchInput): void {
  try {
    window.localStorage.setItem(
      PENDING_POLAR_KEY,
      JSON.stringify({
        ...draft,
        savedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function consumePendingPolarLaunch(): NewLaunchInput | null {
  try {
    const raw = window.localStorage.getItem(PENDING_POLAR_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(PENDING_POLAR_KEY);
    const parsed = JSON.parse(raw) as Partial<NewLaunchInput> & {
      savedAt?: number;
    };
    if (
      !parsed ||
      typeof parsed.name !== 'string' ||
      typeof parsed.tagline !== 'string' ||
      typeof parsed.url !== 'string' ||
      typeof parsed.category !== 'string' ||
      typeof parsed.maker_handle !== 'string' ||
      (parsed.tier !== 'featured' && parsed.tier !== 'hero')
    ) {
      return null;
    }
    return {
      name: parsed.name,
      tagline: parsed.tagline,
      url: parsed.url,
      category: parsed.category,
      ship_type:
        typeof parsed.ship_type === 'string' && parsed.ship_type.trim()
          ? parsed.ship_type.trim()
          : 'Startup',
      maker_handle: parsed.maker_handle,
      tier: parsed.tier,
      license_key: null,
    };
  } catch {
    return null;
  }
}

export function isCheckoutIdProcessed(checkoutId: string): boolean {
  try {
    const raw = window.localStorage.getItem(PROCESSED_CHECKOUTS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(checkoutId);
  } catch {
    return false;
  }
}

export function markCheckoutIdProcessed(checkoutId: string): void {
  try {
    const raw = window.localStorage.getItem(PROCESSED_CHECKOUTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(list)
      ? list.filter((x): x is string => typeof x === 'string')
      : [];
    if (existing.includes(checkoutId)) return;
    const next = [...existing.slice(-24), checkoutId];
    window.localStorage.setItem(PROCESSED_CHECKOUTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}
