"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Route,
  Shield,
  Lock,
  Layers,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { AnimatedText } from "@/components/ui/AnimatedText";
import { LifiTradeWidget } from "@/components/trade/LifiTradeWidget";

/**
 * /trade — the G3MX Exchange.
 *
 * Design language: cyberpunk trading terminal.
 *   - Asymmetric two-column layout on lg+ (widget hero left, intel rail right)
 *   - Editorial display headline with mono eyebrow + tagline
 *   - Live chain ticker strip above the fold
 *   - Glass widget panel with bracket corner accents
 *   - Intel rail = Routing brief + Networks list with status dots + Security
 *   - One signature motion: the chain ticker scrolls horizontally
 *
 * Reuses the global `ticker` keyframe from globals.css (also used by the
 * Hero supported-titles row).
 */
export default function ExchangePage() {
  return (
    <>
      <Navbar />
      <main className="relative">
        {/* Ambient backdrop — cyan bloom top-left, magenta bloom right */}
        <span
          aria-hidden
          className="absolute top-[-15%] left-[-10%] size-[640px] rounded-full pointer-events-none blur-3xl opacity-25 -z-10"
          style={{ background: "var(--color-neon-cyan)" }}
        />
        <span
          aria-hidden
          className="absolute top-[5%] right-[-10%] size-[520px] rounded-full pointer-events-none blur-3xl opacity-20 -z-10"
          style={{ background: "var(--color-neon-magenta)" }}
        />

        {/* Subtle grid backdrop — feels like a terminal surface */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 opacity-[0.04] pointer-events-none [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px]"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 md:pt-12 pb-12 md:pb-20">
          {/* Back link */}
          <Link
            href="/boosts/games"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.22em] text-white/55 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to marketplace
          </Link>

          {/* ── Header — editorial display + mono eyebrow ── */}
          <header className="mt-6 md:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8">
              <div className="text-[10px] font-mono uppercase tracking-[0.4em] text-[var(--color-neon-cyan)] mb-3 flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-[var(--color-neon-cyan)] animate-pulse"
                  style={{ boxShadow: "0 0 10px var(--color-neon-cyan)" }}
                />
                G3MX trading terminal
              </div>
              <h1
                className="font-display font-black text-white leading-[0.92] tracking-[-0.02em]"
                style={{ fontSize: "clamp(3.5rem, 1rem + 9vw, 9rem)" }}
              >
                <AnimatedText as="span" className="block" stagger={0.04}>
                  Exchange
                </AnimatedText>
              </h1>
            </div>
            <div className="lg:col-span-4 lg:pb-3">
              <p className="text-base md:text-lg text-white/70 leading-relaxed">
                Cross-chain liquidity, one click.
                <br />
                <span className="text-white/50">
                  Best routes across 18+ DEX and bridge protocols,
                  aggregated by LI.FI.
                </span>
              </p>
            </div>
          </header>

          {/* ── Chain ticker — the signature motion ── */}
          <div className="mt-8 md:mt-10">
            <ChainTicker />
          </div>

          {/* ── Main: widget hero (left) + intel rail (right) ── */}
          <div className="mt-6 md:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
            {/* Widget panel — glass with bracket corner accents */}
            <section className="lg:col-span-7 xl:col-span-8 relative">
              <BracketCorners />
              <div
                className={[
                  "relative rounded-2xl border border-[var(--color-border-strong)]",
                  "bg-[var(--color-bg-panel)]/70 backdrop-blur-xl",
                  "shadow-[0_24px_64px_-24px_rgba(0,224,200,0.18),0_0_0_1px_rgba(0,224,200,0.05)_inset]",
                  "p-4 sm:p-6 md:p-8",
                  "flex justify-center",
                ].join(" ")}
              >
                <LifiTradeWidget />
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.25em] text-white/45">
                <span>↳ LI.FI v3 router</span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-[var(--color-success)]"
                    style={{ boxShadow: "0 0 8px var(--color-success)" }}
                  />
                  Online
                </span>
              </div>
            </section>

            {/* Intel rail — three stacked panels */}
            <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
              <RailPanel
                eyebrow="Routing"
                icon={Route}
                accent="var(--color-neon-cyan)"
              >
                <p className="text-sm text-white/75 leading-relaxed">
                  Every quote is the best of{" "}
                  <span className="text-white font-semibold">18+ DEXs</span> and{" "}
                  <span className="text-white font-semibold">12 bridges</span>{" "}
                  — slippage, gas, and time-to-finality scored as one number.
                </p>
              </RailPanel>

              <RailPanel
                eyebrow="Networks · 30+"
                icon={Layers}
                accent="var(--color-neon-magenta)"
              >
                <ul className="divide-y divide-white/5">
                  {NETWORKS.map((n) => (
                    <li
                      key={n.label}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          aria-hidden
                          className="size-2 rounded-full shrink-0"
                          style={{
                            background: n.accent,
                            boxShadow: `0 0 6px ${n.accent}`,
                          }}
                        />
                        <span className="text-white/90">{n.label}</span>
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">
                        {n.tag}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/55">
                  + 22 more chains{" "}
                  <ChevronRight className="size-3 text-white/40" />
                </div>
              </RailPanel>

              <RailPanel
                eyebrow="Security"
                icon={Shield}
                accent="var(--color-neon-amber)"
              >
                <ul className="space-y-2 text-sm text-white/80">
                  <SecurityLine icon={Lock}>
                    Non-custodial — funds stay in your wallet
                  </SecurityLine>
                  <SecurityLine icon={Route}>
                    Each route audited by LI.FI before going live
                  </SecurityLine>
                  <SecurityLine icon={Shield}>
                    Slippage and price-impact guards on by default
                  </SecurityLine>
                </ul>
              </RailPanel>
            </aside>
          </div>

          {/* ── Footer attribution ── */}
          <div className="mt-10 md:mt-14 flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-[var(--color-border-subtle)]">
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/40">
              Powered by{" "}
              <span className="text-[var(--color-neon-cyan)]">LI.FI</span> ·
              v3.40
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/40">
              Quotes refresh every 30s · ETA shown per route
            </span>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

// ── Chain ticker ──────────────────────────────────────────────

function ChainTicker() {
  const items = [...TICKER_CHAINS, ...TICKER_CHAINS];
  return (
    <div
      aria-hidden
      className={[
        "overflow-hidden rounded-full border border-[var(--color-border-subtle)]",
        "bg-[var(--color-bg-panel)]/60 backdrop-blur-md",
        "py-2.5",
        "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
      ].join(" ")}
    >
      <div
        className="flex gap-8 whitespace-nowrap"
        style={{ animation: "ticker 60s linear infinite" }}
      >
        {items.map((c, i) => (
          <span
            key={`${c.label}-${i}`}
            className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.25em] text-white/80 shrink-0"
          >
            <span
              className="size-1.5 rounded-full"
              style={{ background: c.accent, boxShadow: `0 0 6px ${c.accent}` }}
            />
            {c.label}
            <span className="text-white/30">·</span>
            <span className="text-[var(--color-success)]">routable</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Bracket corner accents (terminal vibe) ────────────────────

function BracketCorners() {
  const stroke = "var(--color-neon-cyan)";
  const common =
    "absolute size-5 pointer-events-none border-[var(--color-neon-cyan)]/60";
  return (
    <>
      <span
        aria-hidden
        className={`${common} -top-1 -left-1 border-t-2 border-l-2 rounded-tl-[10px]`}
        style={{ borderColor: stroke }}
      />
      <span
        aria-hidden
        className={`${common} -top-1 -right-1 border-t-2 border-r-2 rounded-tr-[10px]`}
        style={{ borderColor: stroke }}
      />
      <span
        aria-hidden
        className={`${common} -bottom-1 -left-1 border-b-2 border-l-2 rounded-bl-[10px]`}
        style={{ borderColor: stroke }}
      />
      <span
        aria-hidden
        className={`${common} -bottom-1 -right-1 border-b-2 border-r-2 rounded-br-[10px]`}
        style={{ borderColor: stroke }}
      />
    </>
  );
}

// ── Intel rail panels ────────────────────────────────────────

function RailPanel({
  eyebrow,
  icon: Icon,
  accent,
  children,
}: {
  eyebrow: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/50 backdrop-blur-md p-5">
      <header className="flex items-center gap-2.5 mb-3">
        <span
          className="grid place-items-center size-7 rounded-md shrink-0"
          style={{
            background: `${accent.replace("var(--", "").replace(")", "")}`,
            backgroundColor: "transparent",
            border: `1px solid ${accent}`,
          }}
        >
          <Icon className="size-3.5" style={{ color: accent }} />
        </span>
        <span
          className="text-[10px] font-mono uppercase tracking-[0.3em]"
          style={{ color: accent }}
        >
          {eyebrow}
        </span>
      </header>
      <div>{children}</div>
    </section>
  );
}

function SecurityLine({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2">
      <Icon className="size-3.5 text-[var(--color-neon-amber)] shrink-0 mt-0.5" />
      <span>{children}</span>
    </li>
  );
}

// ── Data ─────────────────────────────────────────────────────

const NETWORKS = [
  { label: "Ethereum", accent: "#627eea", tag: "Mainnet" },
  { label: "Base", accent: "#0052ff", tag: "Live" },
  { label: "Arbitrum", accent: "#28a0f0", tag: "L2" },
  { label: "Optimism", accent: "#ff0420", tag: "L2" },
  { label: "Polygon", accent: "#8247e5", tag: "PoS" },
  { label: "BNB Chain", accent: "#f3ba2f", tag: "BSC" },
  { label: "Solana", accent: "#14f195", tag: "SVM" },
  { label: "Avalanche", accent: "#e84142", tag: "C-Chain" },
];

const TICKER_CHAINS = [
  { label: "Ethereum", accent: "#627eea" },
  { label: "Base", accent: "#0052ff" },
  { label: "Arbitrum", accent: "#28a0f0" },
  { label: "Optimism", accent: "#ff0420" },
  { label: "Polygon", accent: "#8247e5" },
  { label: "BNB Chain", accent: "#f3ba2f" },
  { label: "Solana", accent: "#14f195" },
  { label: "Avalanche", accent: "#e84142" },
  { label: "zkSync", accent: "#8c8dfc" },
  { label: "Linea", accent: "#61dfff" },
  { label: "Scroll", accent: "#fdc886" },
  { label: "Mantle", accent: "#5cbed8" },
];
