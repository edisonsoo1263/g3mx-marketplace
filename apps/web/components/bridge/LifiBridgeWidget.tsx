"use client";

import { ArrowRightLeft, Sparkles } from "lucide-react";

/**
 * LI.FI Bridge & Swap widget — placeholder.
 *
 * The real widget (`@lifi/widget` v3.40) ships with internally inconsistent
 * Sui dependencies: its bundled `@lifi/sdk@3.16` imports against the old
 * `@mysten/sui` v1 API, while its peer `@mysten/dapp-kit@1.0` needs v2.
 * Whichever `@mysten/sui` we resolve in the tree breaks one of them at
 * webpack compile time.
 *
 * The route, Sidebar entry, and UserMenu shortcut all stay live so the IA
 * is in place. The real integration will land in a follow-up once the
 * upstream dep conflict is resolved (LI.FI v4 alpha appears to address it).
 */
export function LifiBridgeWidget() {
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 p-10 md:p-14 text-center max-w-xl mx-auto">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-5">
        <ArrowRightLeft className="size-6 text-[var(--color-neon-cyan)]" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">
        Bridge & Swap — coming soon
      </h2>
      <p className="mt-2 text-white/65 max-w-md mx-auto">
        We&apos;re wiring up the cross-chain router. Move tokens between 30+
        chains and swap into the currency you need for boosts — all without
        leaving G3MX.
      </p>
      <div className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.3em] text-[var(--color-neon-cyan)]">
        <Sparkles className="size-3" />
        Powered by LI.FI
      </div>
    </div>
  );
}
