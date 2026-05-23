"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDbGames } from "@/hooks/useDbGames";
import { useLocale } from "@/hooks/useLocale";
import { pickGameName, type GameLocale } from "@/lib/types/games";
import type { Locale as UiLocale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";

interface Props {
  /**
   * Called after a link is clicked. Lets the parent close any sidebar
   * drawer hosting the accordion.
   */
  onNavigate: () => void;
}

/** How many games to surface in the sidebar before collapsing the rest behind "more…". */
const SIDEBAR_GAME_LIMIT = 3;

/**
 * BoostsAccordion — file-tree style sub-navigation under the Boosts
 * sidebar entry. Surfaced only when the user is already on a /boosts
 * route (gated by the Sidebar parent).
 *
 * Structure:
 *   Boosts
 *     Browse                       ← link to /boosts/games (Main Boosts)
 *       Counter-Strike 2           ← top-N games with live listings
 *       Valorant
 *       more…                      ← link to /boosts/games when N is capped
 *
 * Games are ordered by product_count (most active first). The cap keeps
 * the sidebar from ballooning when the catalog grows.
 */
export function BoostsAccordion({ onNavigate }: Props) {
  const { games, loading } = useDbGames({ hasListings: true });
  const { locale, t } = useLocale();
  const pathname = usePathname();
  const dbLocale = toDbLocale(locale);

  // Active game is parsed from /boosts/games/<slug> (the per-game route)
  // — the only path that pins us to a specific title.
  const currentGameSlug = useMemo(() => {
    if (!pathname) return "";
    const match = pathname.match(/^\/boosts\/games\/([^/]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }, [pathname]);

  // Sort by activity (product_count desc), then take the top N.
  const topGames = useMemo(() => {
    return [...games]
      .sort((a, b) => (b.product_count ?? 0) - (a.product_count ?? 0))
      .slice(0, SIDEBAR_GAME_LIMIT);
  }, [games]);

  const hasMore = games.length > SIDEBAR_GAME_LIMIT;

  if (loading) return <Skeleton />;
  if (games.length === 0) return null;

  return (
    <ul
      role="tree"
      aria-label="Boosts navigation"
      className="mt-1 space-y-px pl-3"
    >
      {/* Level 2 — "Browse" entry */}
      <li role="treeitem">
        <Link
          href="/boosts/games"
          onClick={onNavigate}
          aria-current={pathname === "/boosts/games" ? "page" : undefined}
          className={cn(
            "block rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors cursor-pointer",
            pathname === "/boosts/games"
              ? "bg-[var(--color-bg-panel-elevated)] text-white"
              : "text-white/75 hover:text-white hover:bg-[var(--color-bg-panel-elevated)]/50",
          )}
        >
          {t("sidebar.boosts.browse")}
        </Link>

        {/* Level 3 — top games */}
        <ul role="group" className="mt-0.5 space-y-px pl-3">
          {topGames.map((g) => {
            const active = g.slug === currentGameSlug;
            return (
              <li key={g.id} role="treeitem">
                <Link
                  href={`/boosts/games/${encodeURIComponent(g.slug)}`}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-2.5 py-1 text-[13px] truncate transition-colors cursor-pointer",
                    active
                      ? "text-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10"
                      : "text-white/65 hover:text-white hover:bg-[var(--color-bg-panel-elevated)]/40",
                  )}
                >
                  {pickGameName(g.name, dbLocale)}
                </Link>
              </li>
            );
          })}

          {hasMore && (
            <li role="treeitem">
              <Link
                href="/boosts/games"
                onClick={onNavigate}
                className="block rounded-md px-2.5 py-1 text-[13px] text-white/45 hover:text-white/85 transition-colors cursor-pointer italic"
              >
                {t("sidebar.boosts.more")}
              </Link>
            </li>
          )}
        </ul>
      </li>
    </ul>
  );
}

function Skeleton() {
  return (
    <ul className="mt-1 space-y-px pl-3" aria-busy="true">
      <li className="h-7 rounded-md bg-[var(--color-bg-panel-elevated)]/30 mx-1 animate-pulse" />
      <li className="ml-3 h-6 rounded-md bg-[var(--color-bg-panel-elevated)]/25 mx-1 animate-pulse" />
      <li className="ml-3 h-6 rounded-md bg-[var(--color-bg-panel-elevated)]/25 mx-1 animate-pulse" />
    </ul>
  );
}

function toDbLocale(uiLocale: UiLocale): GameLocale {
  if (uiLocale === "zh-CN") return "zh_cn";
  if (uiLocale === "zh-TW") return "zh_tw";
  return "en";
}
