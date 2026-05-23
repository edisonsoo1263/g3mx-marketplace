"use client";

import { useQuery } from "@tanstack/react-query";
import { listPublicGames } from "@/lib/api/games-client";
import type { Game, GameCategory, GamePlatform } from "@/lib/types/games";

interface UseDbGamesResult {
  games: Game[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * useDbGames — fetches the active games catalogue from /api/games.
 *
 * Backed by TanStack Query (already wired up in providers.tsx). Multiple
 * components calling this with the same options share a single network
 * request — so the sidebar accordion, the per-game page header, and the
 * Main Boosts grid all hit the cache after the first fetch instead of
 * each triggering their own round-trip.
 *
 * Different opts produce different cache keys, e.g. `useDbGames()` and
 * `useDbGames({ hasListings: true })` are separate cache entries.
 */
export function useDbGames(opts?: {
  category?: GameCategory;
  platform?: GamePlatform;
  service?: "boosting" | "account_trading" | "top_up";
  /**
   * When true, the server excludes games whose product_count is 0.
   * Used by the Boosts grid and the Sidebar accordion to hide games
   * with no live listings.
   */
  hasListings?: boolean;
}): UseDbGamesResult {
  const category = opts?.category;
  const platform = opts?.platform;
  const service = opts?.service;
  const hasListings = opts?.hasListings;

  const { data, error, isLoading, refetch } = useQuery({
    // Query key includes every option so distinct call sites don't share
    // each other's filtered results. TanStack Query deeply compares the
    // key array on every render.
    queryKey: ["games", { category, platform, service, hasListings }],
    queryFn: () =>
      listPublicGames({ category, platform, service, hasListings }),
    // 30s freshness window matches the global default in providers.tsx —
    // long enough that route changes feel instant, short enough that
    // newly published listings appear within a normal browse session.
    staleTime: 30_000,
  });

  return {
    games: data ?? [],
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    refetch: () => {
      void refetch();
    },
  };
}
