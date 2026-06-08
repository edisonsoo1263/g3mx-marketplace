"use client";

import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BoostCard } from "@/components/boosts/BoostCard";
import { useListingsState } from "@/hooks/useListings";
import type { BoostListing } from "@/lib/data/boostListings";

/** How many listings the home shelf surfaces — two rows of four on desktop. */
const MAX_TRENDING = 8;

/**
 * Ranks the live feed for the home shelf: hot listings first, then the
 * most battle-tested by completed orders. Mirrors the "popular" sort on
 * the per-game boosts page so the homepage and marketplace agree on what
 * "trending" means.
 */
function pickTrending(listings: BoostListing[]): BoostListing[] {
  return [...listings]
    .sort(
      (a, b) =>
        Number(b.hot) - Number(a.hot) ||
        b.ordersCompleted - a.ordersCompleted,
    )
    .slice(0, MAX_TRENDING);
}

export function TrendingBoosts() {
  const { listings, isPending } = useListingsState();

  // First fetch in flight — render a skeleton instead of the empty state
  // so a populated marketplace never flashes "No boosters live yet".
  if (isPending) {
    return (
      <section className="relative py-[var(--spacing-section)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Trending"
            title="Top boosters working tonight"
            subtitle="Verified, escrowed, and tracked in real time. Pick your booster like you'd pick a teammate."
          />
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)] animate-pulse"
                aria-hidden
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const trending = pickTrending(listings);

  if (trending.length === 0) {
    return (
      <section className="relative py-[var(--spacing-section)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Trending"
            title="No boosters live yet"
            subtitle="Be the first. List your boosting service and we'll feature it here while the marketplace ramps up."
          />
          <div className="mt-8 rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-panel)]/40 p-10 text-center">
            <div className="mx-auto grid place-items-center size-12 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-4">
              <Sparkles className="size-5 text-[var(--color-neon-cyan)]" />
            </div>
            <p className="text-base text-white/80 max-w-md mx-auto">
              The first 100 boosters get a featured slot for free.
            </p>
            <div className="mt-6">
              <Link href="/sell/onboarding">
                <Button size="md">
                  List your service <ArrowRight className="size-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative py-[var(--spacing-section)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Trending"
          title="Top boosters working tonight"
          subtitle="Verified, escrowed, and tracked in real time. Pick your booster like you'd pick a teammate."
        />

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {trending.map((listing, i) => (
            <BoostCard key={listing.id} listing={listing} index={i} />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link href="/boosts/games" aria-label="View all boosts">
            <Button variant="secondary" size="md">
              View all boosts <ArrowRight className="size-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export function SectionHeader({ eyebrow, title, subtitle }: SectionHeaderProps) {
  return (
    <div className="max-w-2xl">
      <div className="text-xs font-mono uppercase tracking-[0.3em] text-[var(--color-neon-cyan)]">
        {eyebrow}
      </div>
      <h2
        className="mt-3 font-display font-bold text-[var(--color-text-primary)]"
        style={{ fontSize: "var(--text-display)" }}
      >
        {title}
      </h2>
      <p className="mt-3 text-[var(--color-text-secondary)]">{subtitle}</p>
    </div>
  );
}
