export const FEATURED_CHECKOUT_URL =
  'https://checkout.dodopayments.com/buy/shipradar-featured-pass-29';

export const HERO_CHECKOUT_URL =
  'https://checkout.dodopayments.com/buy/shipradar-hero-bundle-69';

export const DODO_LICENSE_VALIDATE_URL =
  'https://live.dodopayments.com/licenses/validate';

export const DEV_TEST_KEYS = {
  featured: 'SHIP-FEAT-2026',
  hero: 'SHIP-HERO-2026',
} as const;

export interface PricingTierInfo {
  id: 'free' | 'featured' | 'hero';
  name: string;
  priceLabel: string;
  cadence: string;
  audience: string;
  description: string;
  deliverables: string[];
}

export const LAUNCH_TIERS: PricingTierInfo[] = [
  {
    id: 'free',
    name: 'Standard Listing',
    priceLabel: '$0',
    cadence: 'Free forever',
    audience: 'For solo builders shipping fast',
    description:
      'Inserts directly into the approved December 2026 directory feed with live community upvotes and a Markdown badge.',
    deliverables: [
      'Immediate placement in the main directory',
      'Live community upvoting & category filtering',
      'Downloadable PNG Share Card & Markdown badge',
    ],
  },
  {
    id: 'featured',
    name: 'Featured Spot',
    priceLabel: '$29',
    cadence: 'One-time',
    audience: 'For launches seeking sustained visibility',
    description:
      'Pinned inside the Featured Spotlight grid at the top of ShipRadar throughout the December 2026 batch.',
    deliverables: [
      'Pinned in the top Featured Spotlight grid',
      'Gold/volt "Featured" badge & direct rel="noopener" link',
      'Copyable Markdown "Featured on ShipRadar" badge',
    ],
  },
  {
    id: 'hero',
    name: 'Launch Booster Hero',
    priceLabel: '$69',
    cadence: 'One-time',
    audience: 'For flagship releases & peak launch traffic',
    description:
      'Top priority placement across the Hero Spotlight and Featured Spotlight grid with highest sort weight.',
    deliverables: [
      'Priority #1 Hero Spotlight placement above the fold',
      'Included placement in Featured Spotlight grid',
      'Volt #d1fe17 Hero border & downloadable Share Card highlight',
    ],
  },
];
