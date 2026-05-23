import { NextRequest, NextResponse } from "next/server";
import { getPublicSupabase } from "@/lib/supabase/server-public";

// Edge runtime ships the function as a V8 isolate at every Vercel POP,
// shaving cold-start latency from ~200ms (serverless Node) to ~10ms.
// Supabase's anon-key client works on edge — no Node-only APIs used here.
export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * CDN cache headers attached to every successful response. Tunable knobs:
 *   - s-maxage=60      Vercel Edge treats the JSON as fresh for 60s
 *   - swr=300          For up to 5 more minutes, serves the stale JSON
 *                       to the user instantly and revalidates in the
 *                       background (no flash, no waiting).
 *
 * Net effect: most users hit a warm CDN response in ~30ms instead of
 * triggering a fresh function invocation + Supabase round-trip.
 *
 * Side effect: product_count on individual games may be up to ~60s
 * stale on the Main Boosts grid. The per-game page reads listings live
 * via useListings() (its own 30s React Query cache with explicit
 * invalidation on publish), so sellers always see their new listings
 * immediately.
 */
const PUBLIC_CACHE = "public, s-maxage=60, stale-while-revalidate=300";

/**
 * GET /api/games — public list of active games, each augmented with the
 * number of live listings (`product_count`).
 *
 * Uses the publishable (anon) Supabase key. RLS already restricts results
 * to `is_active=true AND deleted_at IS NULL` on the games table; listings
 * are public-readable by their own policy.
 *
 * Query params:
 *   - category=FPS         Filter by legacy category text column
 *   - platform=PC          Filter by platform array (contains)
 *   - service=boosting     Filter by service-enabled JSONB flag
 *   - active=1             Legacy: only is_active=true rows
 *   - has_listings=1       Buyable view: enforces is_active=true AND
 *                          product_count > 0. Used by the Boosts grid and
 *                          Sidebar accordion so users only see launched
 *                          games that have at least one live listing.
 *
 * Returns `{ games: [] }` (HTTP 200) when:
 *   - Supabase env isn't configured (degrade gracefully during early dev)
 *   - The `games` table doesn't exist (SQL migration not yet run)
 *
 * Returns 500 only on unexpected Supabase errors from the primary games
 * query. A failure on the listings counter is non-fatal: every game gets
 * product_count=0 and the warning is logged.
 */
export async function GET(req: NextRequest): Promise<Response> {
  const sb = getPublicSupabase();
  if (!sb) {
    return NextResponse.json(
      { games: [] },
      { headers: { "Cache-Control": PUBLIC_CACHE } },
    );
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const platform = searchParams.get("platform");
  const service = searchParams.get("service");
  const hasListingsOnly = searchParams.get("has_listings") === "1";

  // Return ALL non-deleted games (active + "coming soon"). UI distinguishes
  // them visually via the is_active flag. RLS must permit reads of inactive
  // rows — see supabase/games-show-all.sql for the policy migration.
  let query = sb.from("games").select("*").is("deleted_at", null);

  // Opt-in legacy filter: ?active=1 keeps the old behaviour for any caller
  // that needs only-live rows. `has_listings=1` implies the same constraint
  // — a "SOON" game with a stray listing shouldn't appear in shopper-facing
  // surfaces, so we couple both at the DB layer.
  if (searchParams.get("active") === "1" || hasListingsOnly) {
    query = query.eq("is_active", true);
  }

  if (category) query = query.eq("category", category);
  if (platform) query = query.contains("platforms", [platform]);
  if (service === "boosting" || service === "account_trading" || service === "top_up") {
    query = query.eq(`services->${service}->>enabled`, "true");
  }

  query = query
    .order("priority_tier", { ascending: true })
    .order("slug", { ascending: true });

  const { data: gamesRows, error } = await query;
  if (error) {
    // "relation public.games does not exist" = SQL hasn't been run yet.
    // Degrade gracefully so the UI shows an empty grid instead of console errors.
    if (
      error.code === "42P01" ||
      /does not exist|relation.*games/i.test(error.message)
    ) {
      console.warn(
        "[/api/games] games table missing — has supabase/games.sql been run?",
      );
      return NextResponse.json(
        { games: [] },
        { headers: { "Cache-Control": PUBLIC_CACHE } },
      );
    }
    console.error("[/api/games] error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // ── Listing counts ────────────────────────────────────────────
  // One small query pulls just the `game` slug column from every row in
  // `listings`. Aggregation happens in Node — listings volume is small
  // during beta. If this becomes hot, swap for a SQL VIEW or RPC.
  const counts = new Map<string, number>();
  const { data: listingRows, error: listingsErr } = await sb
    .from("listings")
    .select("game");

  if (listingsErr) {
    // Non-fatal: every game gets product_count=0. Log it so a missing
    // listings table or RLS misconfig is visible in server logs.
    console.warn(
      "[/api/games] listings count query failed:",
      listingsErr.message,
    );
  } else {
    for (const row of (listingRows ?? []) as Array<{ game: string }>) {
      counts.set(row.game, (counts.get(row.game) ?? 0) + 1);
    }
  }

  // Augment each game with its product_count, then optionally filter
  // out games with zero listings (the Boosts page passes has_listings=1).
  const games = (gamesRows ?? [])
    .map((g) => ({
      ...g,
      product_count: counts.get((g as { slug: string }).slug) ?? 0,
    }))
    .filter((g) => (hasListingsOnly ? g.product_count > 0 : true));

  return NextResponse.json(
    { games },
    { headers: { "Cache-Control": PUBLIC_CACHE } },
  );
}
