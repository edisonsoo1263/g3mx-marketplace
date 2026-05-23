import type { Rarity } from "@/components/ui/GlowingBorder";
import type { QueueType, Region } from "@/lib/data/ranks";

/**
 * Suggested service types — sellers can also type their own custom value.
 * Used purely for autocomplete chips in the seller wizard and as quick filters
 * on the marketplace; never validated against on read.
 */
export const suggestedServiceTypes = [
  "Rank Boost",
  "Placement Matches",
  "Coaching",
  "Daily Wins",
  "Achievement",
  "Win Boost",
  "Account Leveling",
  "Quest Completion",
  "Raid Carry",
  "Tournament Coaching",
] as const;

/**
 * @deprecated Service type is now free-form to support custom seller offerings.
 * Kept as `string` alias so legacy code keeps compiling — prefer `string` for
 * new code and use `suggestedServiceTypes` for the autocomplete chip list.
 */
export type ServiceType = string;

/** @deprecated Use `suggestedServiceTypes` for the autocomplete list. */
export const serviceTypes = suggestedServiceTypes;

export type ServiceMode = "discord_stream" | "offline" | "both";

export interface BoostListing {
  id: string;
  /** Primary game slug — first entry of `games[]`. Kept for filter compat. */
  game: string;
  /** Full list of games this listing covers (1-39). */
  games: string[];
  /** Free-form service label (e.g. "Rank Boost", "Speed-run Coaching"). */
  serviceType: string;
  title: string;
  /** Full marketing description shown on the PDP. */
  description: string;
  /**
   * Seller-uploaded cover images, in display order. First image is the
   * marketplace grid thumbnail; the rest become the PDP gallery.
   */
  coverImages: string[];
  fromRankId: string;
  toRankId: string;
  /** Index of fromRank in its ladder. Pre-baked for cheap filtering. */
  fromIdx: number;
  /** Index of toRank in its ladder. */
  toIdx: number;
  region: Region;
  queueType: QueueType;
  priceUsd: number;
  etaHours: number;
  responseMinutes: number;
  boosterTag: string;
  boosterAvatarSeed: string;
  /**
   * On-chain payout address for the seller, when known. Optional because
   * legacy / Privy-only listings may not have a linked wallet yet — the
   * CheckoutDrawer falls back to the platform deployer address in that
   * case so escrow buys still complete.
   */
  sellerWalletAddress?: string;
  boosterRating: number;
  ordersCompleted: number;
  rarity: Rarity;
  hot: boolean;
  /** How the seller delivers the service. */
  mode: ServiceMode;
  options: {
    offlineMode: boolean;
    streamSession: boolean;
    priorityQueue: boolean;
  };
}

/**
 * Seed catalog of boost listings. Spans all six supported games. Replace with
 * a real query against Supabase / Postgres in v0.2.
 */
export const boostListings: BoostListing[] = [];

export interface CompletedOrder {
  id: string;
  boosterTag: string;
  game: string;
  fromRankId: string;
  toRankId: string;
  hoursAgo: number;
  durationHours: number;
  priceUsd: number;
}

export const recentlyCompleted: CompletedOrder[] = [];
