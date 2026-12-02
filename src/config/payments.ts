export const POLAR_FEATURED_CHECKOUT_URL = (
  import.meta.env.VITE_POLAR_FEATURED_CHECKOUT_URL as string | undefined
)?.trim();

export const POLAR_HERO_CHECKOUT_URL = (
  import.meta.env.VITE_POLAR_HERO_CHECKOUT_URL as string | undefined
)?.trim();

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
    priceLabel: '$9',
    cadence: 'One-time',
    audience: 'For launches seeking sustained visibility',
    description:
      'Pinned inside the Featured Ships spotlight grid at the top of ShipRadar throughout the December 2026 batch.',
    deliverables: [
      'Pinned in the top Featured Ships spotlight grid',
      'Amber Featured badge & direct rel="noopener" link',
      'Copyable Markdown "Featured on ShipRadar" badge',
    ],
  },
  {
    id: 'hero',
    name: 'Launch Booster Hero',
    priceLabel: '$19',
    cadence: 'One-time',
    audience: 'For flagship releases & peak launch traffic',
    description:
      'Top priority placement across the Hero Spotlight and Featured Ships grid with highest sort weight.',
    deliverables: [
      'Priority #1 Hero Spotlight placement above the fold',
      'Included placement in Featured Ships spotlight grid',
      'Volt #d1fe17 Hero border & downloadable Share Card highlight',
    ],
  },
];
