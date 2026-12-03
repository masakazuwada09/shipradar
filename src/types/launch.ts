export type LaunchCategory =
  | 'AI Tools'
  | 'DevTools'
  | 'SaaS'
  | 'Browser Extensions'
  | 'Design';

export const LAUNCH_CATEGORIES = [
  'All',
  'AI Tools',
  'DevTools',
  'SaaS',
  'Browser Extensions',
  'Design',
] as const;

export type LaunchTier = 'free' | 'featured' | 'hero';

export type SortOption = 'trending' | 'newest';

export interface ProductLaunch {
  id: string;
  name: string;
  tagline: string;
  url: string;
  category: LaunchCategory | string;
  ship_type?: string | null;
  maker_handle: string;
  tier: LaunchTier;
  license_key: string | null;
  upvotes: number;
  approved: boolean;
  created_at: string;
}

export interface NewLaunchInput {
  name: string;
  tagline: string;
  url: string;
  category: LaunchCategory;
  ship_type: string;
  maker_handle: string;
  tier: LaunchTier;
  license_key: string | null;
}

export interface RevenueLeaderboardEntry {
  rank: number;
  builder: string;
  avatarUrl: string | null;
  initial: string;
  revenueText: string;
  revenueAmount: number;
}

export interface RevenueLeaderboardResponse {
  sourceUrl: string;
  shownCount: number;
  totalParticipants: number;
  entries: RevenueLeaderboardEntry[];
  fetchedAt: string;
}
