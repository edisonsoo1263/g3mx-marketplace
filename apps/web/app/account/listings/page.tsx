"use client";

import Link from "next/link";
import { ArrowLeft, Lock, Plus, Store } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { ListingsPanel } from "@/components/account/ListingsPanel";
import { cn } from "@/lib/utils/cn";

export default function MyListingsPage() {
  const { user, isReady, isAuthenticated, loginWithWallet } = useAuth();

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
        <Link
          href="/boosts/games"
          className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-4" /> Back to marketplace
        </Link>

        <header className="space-y-3 flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-3">
            <PixelBadge tone="magenta">
              <Store className="size-3" /> Seller dashboard
            </PixelBadge>
            <h1
              className="font-display font-black tracking-tight text-white"
              style={{ fontSize: "var(--text-display)", lineHeight: 1.05 }}
            >
              My Listings
            </h1>
            <p className="text-white/70 max-w-2xl">
              Every boost you&apos;re selling on the marketplace. Manage what
              shows up to buyers — pause, retire, or list something new.
            </p>
          </div>
          <Link
            href="/sell/onboarding"
            className={cn(
              "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full",
              "text-sm font-semibold text-[var(--color-text-inverse)] cursor-pointer",
              "bg-[var(--color-neon-cyan)] hover:brightness-110 active:scale-[0.98]",
              "transition-[filter,transform] duration-150 shrink-0",
            )}
          >
            <Plus className="size-4" /> New listing
          </Link>
        </header>

        {!isReady ? (
          <SkeletonState />
        ) : !isAuthenticated || !user ? (
          <ConnectGate
            onConnect={() => loginWithWallet().catch(() => undefined)}
          />
        ) : (
          <ListingsPanel />
        )}
      </main>
      <Footer />
    </>
  );
}

// ── States ─────────────────────────────────────────────────────

function SkeletonState() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-[100px] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-[420px] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

function ConnectGate({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-10 md:p-14 text-center max-w-2xl mx-auto">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-5">
        <Lock className="size-6 text-[var(--color-neon-cyan)]" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">
        Sign in to manage your listings
      </h2>
      <p className="mt-2 text-white/70 max-w-md mx-auto">
        Your listings are tied to your wallet or social login.
      </p>
      <div className="mt-7">
        <Button size="lg" onClick={onConnect}>
          Connect wallet or social
        </Button>
      </div>
    </div>
  );
}
