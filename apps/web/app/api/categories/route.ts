import { NextRequest, NextResponse } from "next/server";
import { getPublicSupabase } from "@/lib/supabase/server-public";

// Edge runtime — see /api/games/route.ts for the rationale.
export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * Categories change very rarely (admin-only). A 5-minute fresh window
 * with a 1-hour SWR tail keeps the sidebar accordion served from the
 * CDN almost universally — fresh fetches happen only when categories
 * are actually edited.
 */
const PUBLIC_CACHE = "public, s-maxage=300, stale-while-revalidate=3600";

/**
 * GET /api/categories — public list of active categories.
 *
 * Mirrors /api/games: publishable (anon) key + RLS-gated public reads
 * (is_active=true AND deleted_at IS NULL).
 *
 * Returns `{ categories: [] }` (HTTP 200) when:
 *   - Supabase env isn't configured (degrade gracefully during early dev)
 *   - The `categories` table doesn't exist (SQL migration not yet run)
 *
 * Returns 500 only on unexpected Supabase errors.
 *
 * Ordered by display_order ASC, then slug ASC — keeps the sidebar
 * accordion stable (FPS / MOBA / Battle Royale first).
 */
export async function GET(req: NextRequest): Promise<Response> {
  const sb = getPublicSupabase();
  if (!sb) {
    return NextResponse.json(
      { categories: [] },
      { headers: { "Cache-Control": PUBLIC_CACHE } },
    );
  }

  const { searchParams } = new URL(req.url);

  let query = sb.from("categories").select("*").is("deleted_at", null);

  // Opt-in legacy filter: ?active=1 keeps only-live rows. By default we
  // return both active and inactive — admin UI needs to see the full set.
  if (searchParams.get("active") === "1") {
    query = query.eq("is_active", true);
  }

  query = query
    .order("display_order", { ascending: true })
    .order("slug", { ascending: true });

  const { data, error } = await query;
  if (error) {
    // "relation public.categories does not exist" = migration hasn't been run.
    // Degrade gracefully so the sidebar shows an empty accordion instead of
    // a console error storm.
    if (
      error.code === "42P01" ||
      /does not exist|relation.*categories/i.test(error.message)
    ) {
      console.warn(
        "[/api/categories] categories table missing — has supabase/categories.sql been run?",
      );
      return NextResponse.json(
        { categories: [] },
        { headers: { "Cache-Control": PUBLIC_CACHE } },
      );
    }
    console.error("[/api/categories] error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(
    { categories: data ?? [] },
    { headers: { "Cache-Control": PUBLIC_CACHE } },
  );
}
