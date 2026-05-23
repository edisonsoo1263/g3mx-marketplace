"use client";

import { useEffect, useState } from "react";
import { games as fallbackGames } from "@/lib/data/catalog";

export interface CatalogGame {
  slug: string;
  name: string;
  publisher?: string;
  region?: string;
  /** Hex accent for chip dots etc. Optional — defaults to white. */
  accent?: string;
}

interface ApiGameRow {
  slug: string;
  name: { en?: string } | null;
  publisher: string | null;
  region_focus?: string[] | null;
  is_active?: boolean;
}

function fallbackList(): CatalogGame[] {
  return fallbackGames.map((g) => ({
    slug: g.slug,
    name: g.name,
    publisher: g.publisher,
    region: g.region,
    accent: g.accent,
  }));
}

/**
 * Fetches the full G3MX game catalogue (all 39 games when Supabase is
 * configured). Falls back to the curated top-10 local catalog when the API
 * is unavailable. Always returns a non-empty array so the seller wizard
 * never renders an empty game grid.
 */
export function useAllGames(): { games: CatalogGame[]; loading: boolean } {
  const [games, setGames] = useState<CatalogGame[]>(() => fallbackList());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/games", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as { games?: ApiGameRow[] };
        const list = body.games ?? [];
        if (list.length === 0) {
          // API returned empty — keep the local fallback so the grid still
          // has games to pick from.
          if (!cancelled) setLoading(false);
          return;
        }
        const mapped: CatalogGame[] = list.map((row) => ({
          slug: row.slug,
          name: row.name?.en ?? row.slug,
          publisher: row.publisher ?? undefined,
          region: row.region_focus?.[0] ?? undefined,
        }));
        if (!cancelled) {
          setGames(mapped);
          setLoading(false);
        }
      } catch {
        // Network or parse failure — leave the local fallback in place.
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { games, loading };
}
