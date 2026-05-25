"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRightLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { LifiBridgeWidget } from "@/components/bridge/LifiBridgeWidget";

/**
 * /bridge — Standalone Bridge & Swap surface powered by the LI.FI widget.
 *
 * Mounts the LI.FI widget centred on a dark panel with a back-link to the
 * marketplace. The widget reuses the app's existing wagmi + react-query
 * providers (see `app/providers.tsx`), so the connected wallet is the same
 * one used everywhere else on G3MX.
 */
export default function BridgeAndSwapPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
        <Link
          href="/boosts/games"
          className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-4" /> Back to marketplace
        </Link>

        <header className="space-y-3">
          <PixelBadge tone="cyan">
            <ArrowRightLeft className="size-3" /> Bridge & Swap
          </PixelBadge>
          <h1
            className="font-display font-black tracking-tight text-white"
            style={{ fontSize: "var(--text-display)", lineHeight: 1.05 }}
          >
            Move tokens across chains
          </h1>
          <p className="text-white/70 max-w-2xl">
            Swap and bridge between 30+ chains and 5,000+ tokens. Quotes,
            routing, and execution are powered by LI.FI — funds stay in
            your connected wallet the whole time.
          </p>
        </header>

        <div className="flex justify-center">
          <LifiBridgeWidget />
        </div>
      </main>
      <Footer />
    </>
  );
}
