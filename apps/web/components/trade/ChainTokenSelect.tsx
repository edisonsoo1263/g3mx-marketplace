"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Search, X } from "lucide-react";
import { NetworkIcon } from "@web3icons/react/dynamic";
import type { Token } from "@lifi/sdk";
import { cn } from "@/lib/utils/cn";
import { TRADE_CHAINS } from "@/lib/trade/chains";
import { useLifiTokens } from "@/hooks/trade/useLifiTokens";

interface Props {
  open: boolean;
  /** Which side of the trade is being edited — only affects the title. */
  side: "from" | "to";
  chainId: number;
  onClose: () => void;
  onSelectChain: (chainId: number) => void;
  onSelectToken: (token: Token) => void;
}

// Render at most this many rows after filtering — token lists run to the
// hundreds and we don't need a virtualized list for a picker.
const MAX_ROWS = 80;

/**
 * Chain + token picker. Portaled modal (full-screen on mobile, centered card
 * on desktop) styled to the G3MX terminal: a chain rail across the top, a
 * search field, then the token list for the active chain.
 */
export function ChainTokenSelect({
  open,
  side,
  chainId,
  onClose,
  onSelectChain,
  onSelectToken,
}: Props) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const { data: tokens, isLoading } = useLifiTokens(open ? chainId : undefined);

  useEffect(() => setMounted(true), []);

  // Reset the search whenever the modal reopens or switches chain.
  useEffect(() => {
    if (open) setQuery("");
  }, [open, chainId]);

  // Esc to close + lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const list = tokens ?? [];
    const q = query.trim().toLowerCase();
    const matched = q
      ? list.filter(
          (t) =>
            t.symbol.toLowerCase().includes(q) ||
            t.name.toLowerCase().includes(q) ||
            t.address.toLowerCase() === q,
        )
      : list;
    return matched.slice(0, MAX_ROWS);
  }, [tokens, query]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="ct-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
            aria-hidden
          />
          <motion.div
            key="ct-panel"
            role="dialog"
            aria-label={`Select ${side} token`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "fixed z-[9999] flex flex-col overflow-hidden",
              "inset-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2",
              "sm:w-[440px] sm:max-h-[78vh] sm:rounded-2xl",
              "bg-[var(--color-bg-panel)] sm:border border-[var(--color-border-strong)]",
              "shadow-[0_24px_64px_rgb(0_0_0/60%)]",
            )}
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 h-14 px-4 sm:px-5 border-b border-[var(--color-border-subtle)] shrink-0">
              <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-white/60">
                Select {side === "from" ? "from" : "to"} token
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid place-items-center size-9 rounded-md text-white/65 hover:text-white hover:bg-[var(--color-bg-panel-elevated)] transition-colors cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </header>

            {/* Chain rail */}
            <div className="px-4 sm:px-5 pt-3.5 shrink-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/45 mb-2">
                Network
              </div>
              <div className="flex flex-wrap gap-2">
                {TRADE_CHAINS.map((c) => {
                  const active = c.id === chainId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectChain(c.id)}
                      className={cn(
                        "inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border-2 cursor-pointer transition-[border-color,background-color] duration-150",
                        active
                          ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10"
                          : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 hover:border-[var(--color-border-strong)]",
                      )}
                    >
                      <span
                        className="grid place-items-center size-6 rounded-full overflow-hidden shrink-0"
                        style={{ background: `${c.accent}22` }}
                      >
                        <NetworkIcon name={c.networkIcon} size={18} variant="branded" />
                      </span>
                      <span className="text-xs font-semibold text-white">{c.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search */}
            <div className="px-4 sm:px-5 pt-3 pb-3 shrink-0">
              <label className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-deep)]/70 focus-within:border-[var(--color-neon-cyan)] transition-colors">
                <Search className="size-4 text-white/45 shrink-0" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name or paste address"
                  className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-white/40"
                  aria-label="Search tokens"
                />
              </label>
            </div>

            {/* Token list */}
            <div className="flex-1 overflow-y-auto px-2 sm:px-2.5 pb-3 min-h-0">
              {isLoading ? (
                <TokenSkeleton />
              ) : filtered.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-white/50">
                  No tokens match.
                </div>
              ) : (
                <ul>
                  {filtered.map((t) => (
                    <li key={`${t.chainId}-${t.address}`}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectToken(t);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-[var(--color-bg-panel-elevated)]/70 cursor-pointer transition-colors"
                      >
                        <TokenLogo token={t} />
                        <span className="min-w-0 leading-tight">
                          <span className="block text-sm font-semibold text-white truncate">
                            {t.symbol}
                          </span>
                          <span className="block text-xs text-white/50 truncate">
                            {t.name}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function TokenLogo({ token }: { token: Token }) {
  if (token.logoURI) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={token.logoURI}
        alt=""
        className="size-9 rounded-full shrink-0 bg-[var(--color-bg-panel-elevated)]"
        loading="lazy"
      />
    );
  }
  return (
    <span className="grid place-items-center size-9 rounded-full shrink-0 bg-[var(--color-bg-panel-elevated)] text-[11px] font-bold text-white/70">
      {token.symbol.slice(0, 3)}
    </span>
  );
}

function TokenSkeleton() {
  return (
    <ul className="space-y-1 px-1 pt-1">
      {Array.from({ length: 8 }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 px-3 py-2.5">
          <span className="size-9 rounded-full bg-[var(--color-bg-panel-elevated)] animate-pulse" />
          <span className="flex-1">
            <span className="block h-3 w-16 rounded bg-[var(--color-bg-panel-elevated)] animate-pulse" />
            <span className="mt-1.5 block h-2.5 w-28 rounded bg-[var(--color-bg-panel-elevated)] animate-pulse" />
          </span>
        </li>
      ))}
    </ul>
  );
}
