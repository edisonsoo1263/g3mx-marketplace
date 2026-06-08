"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { boostListings, type BoostListing } from "@/lib/data/boostListings";
import {
  getPublishedListings,
  LISTINGS_UPDATED_EVENT,
} from "@/lib/data/userListings";

const LISTINGS_KEY = ["listings"] as const;

/**
 * Shared query + invalidation wiring for the marketplace feed.
 *
 * Backed by TanStack Query — multiple components calling useListings
 * share a single Supabase round-trip. Custom events still drive
 * invalidation:
 *
 *   - `g3mx:listings-updated` (same-tab) — fired by addPublishedListing /
 *     removePublishedListing in lib/data/userListings.ts. Triggers an
 *     immediate refetch so the seller sees their listing live without a
 *     manual reload.
 *
 *   - native `storage` event (cross-tab) — same idea, but across
 *     browser tabs. If the user publishes in tab A, tab B refetches.
 *
 * SSR-safe: the query gates on a client-side effect for event listeners;
 * the initial fetch runs after hydration just like the seed catalog
 * fallback in the original hook.
 */
function useListingsQuery() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: LISTINGS_KEY,
    queryFn: getPublishedListings,
    staleTime: 30_000,
  });

  useEffect(() => {
    function invalidate() {
      void queryClient.invalidateQueries({ queryKey: LISTINGS_KEY });
    }
    window.addEventListener(LISTINGS_UPDATED_EVENT, invalidate);
    window.addEventListener("storage", invalidate);
    return () => {
      window.removeEventListener(LISTINGS_UPDATED_EVENT, invalidate);
      window.removeEventListener("storage", invalidate);
    };
  }, [queryClient]);

  return query;
}

/** Merge Supabase user listings (newest first) ahead of the static seed. */
function mergeFeed(userListings: BoostListing[]): BoostListing[] {
  // User listings come first so the seller's just-published listing is
  // visible before any seed entries.
  return [...userListings, ...boostListings];
}

/**
 * useListings — returns the full marketplace feed: Supabase-backed
 * user-published listings (newest first) merged with the static seed
 * catalog.
 */
export function useListings(): BoostListing[] {
  const { data: userListings = [] } = useListingsQuery();
  return mergeFeed(userListings);
}

export interface ListingsState {
  listings: BoostListing[];
  /** True only on the very first fetch (no cached data yet). */
  isPending: boolean;
}

/**
 * useListingsState — loading-aware variant for surfaces that must not
 * flash an empty state before the first Supabase round-trip resolves
 * (e.g. the home "Trending" shelf). Same shared cache as useListings.
 */
export function useListingsState(): ListingsState {
  const { data: userListings = [], isPending } = useListingsQuery();
  return { listings: mergeFeed(userListings), isPending };
}
