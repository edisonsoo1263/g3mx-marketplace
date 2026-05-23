"use client";

import Link from "next/link";
import { ArrowLeft, Lock, Package } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { useAuth } from "@/hooks/useAuth";
import { OrdersPanel } from "@/components/account/OrdersPanel";

export default function MyOrdersPage() {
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

        <header className="space-y-3">
          <PixelBadge tone="cyan">
            <Package className="size-3" /> Buyer dashboard
          </PixelBadge>
          <h1
            className="font-display font-black tracking-tight text-white"
            style={{ fontSize: "var(--text-display)", lineHeight: 1.05 }}
          >
            My Orders
          </h1>
          <p className="text-white/70 max-w-2xl">
            Track every boost you&apos;ve commissioned, message the booster, and
            release escrow once the work checks out. New activity surfaces here
            in real time.
          </p>
        </header>

        {!isReady ? (
          <SkeletonState />
        ) : !isAuthenticated || !user ? (
          <ConnectGate
            onConnect={() => loginWithWallet().catch(() => undefined)}
          />
        ) : (
          <OrdersPanel />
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[100px] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse"
          />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-[160px] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse"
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
        Sign in to see your orders
      </h2>
      <p className="mt-2 text-white/70 max-w-md mx-auto">
        Your boosts, escrow status, and booster chats live behind your wallet
        or social login.
      </p>
      <div className="mt-7">
        <Button size="lg" onClick={onConnect}>
          Connect wallet or social
        </Button>
      </div>
    </div>
  );
}
