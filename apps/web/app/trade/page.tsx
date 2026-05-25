"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, Shield, Zap, Layers } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { LifiTradeWidget } from "@/components/trade/LifiTradeWidget";

/**
 * /trade — Cross-chain swap + bridge page powered by the LI.FI widget.
 *
 * Layout takes design cues from app.layer3.xyz/trade: centred widget on
 * a soft glow panel, supported-chain ticker above, trust-stat row below.
 * The widget reuses the app-wide wagmi + react-query providers so the
 * connected wallet drives every quote and tx.
 */
export default function TradePage() {
  return (
    <>
      <Navbar />
      <main className="relative">
        {/* Ambient backdrop — soft cyan + magenta blooms behind the widget */}
        <span
          aria-hidden
          className="absolute top-[-10%] left-1/2 -translate-x-1/2 size-[640px] rounded-full pointer-events-none blur-3xl opacity-25 -z-10"
          style={{ background: "var(--color-neon-cyan)" }}
        />
        <span
          aria-hidden
          className="absolute top-[10%] right-[-10%] size-[420px] rounded-full pointer-events-none blur-3xl opacity-20 -z-10"
          style={{ background: "var(--color-neon-magenta)" }}
        />

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
          <Link
            href="/boosts/games"
            className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-4" /> Back to marketplace
          </Link>

          {/* Hero */}
          <header className="text-center space-y-4">
            <div className="flex justify-center">
              <PixelBadge tone="cyan">
                <ArrowRightLeft className="size-3" /> Cross-chain trade
              </PixelBadge>
            </div>
            <h1
              className="font-display font-black tracking-tight text-white"
              style={{ fontSize: "var(--text-display)", lineHeight: 1.02 }}
            >
              Trade
            </h1>
            <p className="text-white/70 max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
              Swap and bridge between 30+ chains and 5,000+ tokens in a single
              flow. Best routes, instant quotes, your wallet stays in control.
            </p>

            {/* Supported chains — quick visual proof of breadth */}
            <ul className="mt-2 flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
              {SUPPORTED_CHAINS.map((c) => (
                <li key={c.label}>
                  <span
                    className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border border-white/10 bg-[var(--color-bg-panel)]/70 backdrop-blur-md text-[11px] font-medium text-white/85"
                    title={c.label}
                  >
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full shrink-0"
                      style={{
                        background: c.accent,
                        boxShadow: `0 0 6px ${c.accent}`,
                      }}
                    />
                    {c.label}
                  </span>
                </li>
              ))}
              <li>
                <span className="inline-flex items-center h-7 px-3 rounded-full border border-white/10 bg-[var(--color-bg-panel)]/40 text-[11px] font-medium text-white/55">
                  + 22 more
                </span>
              </li>
            </ul>
          </header>

          {/* Widget — centered on the page */}
          <div className="flex justify-center">
            <LifiTradeWidget />
          </div>

          {/* Trust strip */}
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto">
            <TrustStat
              icon={Layers}
              value="30+"
              label="Chains supported"
              accent="var(--color-neon-cyan)"
            />
            <TrustStat
              icon={Zap}
              value="5,000+"
              label="Tokens routable"
              accent="var(--color-neon-magenta)"
            />
            <TrustStat
              icon={Shield}
              value="Non-custodial"
              label="Funds stay in your wallet"
              accent="var(--color-neon-amber)"
            />
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}

const SUPPORTED_CHAINS = [
  { label: "Ethereum", accent: "#627eea" },
  { label: "Base", accent: "#0052ff" },
  { label: "Arbitrum", accent: "#28a0f0" },
  { label: "Optimism", accent: "#ff0420" },
  { label: "Polygon", accent: "#8247e5" },
  { label: "BNB Chain", accent: "#f3ba2f" },
  { label: "Solana", accent: "#14f195" },
  { label: "Avalanche", accent: "#e84142" },
];

function TrustStat({
  icon: Icon,
  value,
  label,
  accent,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  value: string;
  label: string;
  accent: string;
}) {
  return (
    <li className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/50 backdrop-blur-md p-4 flex items-center gap-3">
      <span
        className="grid place-items-center size-10 rounded-lg shrink-0"
        style={{
          background: `${accent}1a`,
          border: `1px solid ${accent}55`,
        }}
      >
        <Icon className="size-5" style={{ color: accent }} />
      </span>
      <div className="leading-tight min-w-0">
        <div className="text-base font-display font-bold text-white truncate">
          {value}
        </div>
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/60 truncate">
          {label}
        </div>
      </div>
    </li>
  );
}
