"use client";

import { ChevronRight, Clock, MapPin, Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  formatCountdown,
  formatOrderId,
  formatPrice,
  formatRelativeTime,
  type Order,
} from "@/lib/data/orders";
import { OrderStatusBadge } from "./OrderStatusBadge";

interface Props {
  order: Order;
  onOpen: (order: Order) => void;
}

const ACCENT_COLOR: Record<Order["service"]["accent"], string> = {
  cyan: "var(--color-neon-cyan)",
  magenta: "var(--color-neon-magenta)",
  violet: "var(--color-neon-violet)",
  amber: "var(--color-neon-amber)",
};

// ─────────────────────────────────────────────────────────────────────────
//   OrderCard — "receipt-style" tile
// ─────────────────────────────────────────────────────────────────────────
//
//   Designed so the buyer can answer "what did I order?" in under a second:
//   a large emoji hero on the left, Archivo Black headline for the service
//   title, and a single readable description line for the climb. Everything
//   that isn't part of "what did I buy" (booster chips, message counts,
//   add-on toggles) lives in the detail drawer instead.
//
//   Layout:
//     ┌──────────────────────────────────────────────────────────────┐
//     │  ┌──────┐  GAME · TYPE                     [ STATUS BADGE ] │
//     │  │ EMOJI│                                                    │
//     │  │ TILE │  ORDER TITLE  (Archivo Black, accent-glowing)      │
//     │  └──────┘  Plat II → Diamond I                               │
//     │                                                              │
//     │  ┌─ Region ─┐ ┌─ Queue ─┐ ┌─ ETA ─┐                           │
//     │                                                              │
//     │  [progress bar — only when active]                            │
//     │                                                              │
//     │  ────────────────────────────────────────────────────────    │
//     │  @booster · ★ 5.00            $89.99 USDC   ORD · 8ML22L  >  │
//     └──────────────────────────────────────────────────────────────┘
//

export function OrderCard({ order, onOpen }: Props) {
  const accent = ACCENT_COLOR[order.service.accent];
  const progressPct = Math.round(order.ranks.progress * 100);
  const isInProgress = order.status === "in_progress";
  const isActive =
    isInProgress || order.status === "accepted" || order.status === "review";
  const placedAgo = formatRelativeTime(order.sla.placedAt);

  // Short countdown line shown next to the progress bar when relevant.
  const etaText = (() => {
    if (isInProgress && order.sla.startedAt && progressPct < 100) {
      const startedAt = new Date(order.sla.startedAt).getTime();
      const dueAt = startedAt + order.sla.etaHours * 60 * 60 * 1000;
      return formatCountdown(new Date(dueAt).toISOString());
    }
    if (order.status === "review" && order.sla.autoReleaseAt) {
      return `Auto-release ${formatCountdown(order.sla.autoReleaseAt)}`;
    }
    if (order.status === "accepted") return "Starting soon";
    return null;
  })();

  return (
    <button
      type="button"
      onClick={() => onOpen(order)}
      aria-label={`Order ${formatOrderId(order.id)} — ${order.service.title}`}
      className={cn(
        "group relative w-full text-left",
        "rounded-2xl border border-[var(--color-border-subtle)]",
        "bg-[var(--color-bg-panel)]/70 hover:bg-[var(--color-bg-panel)]",
        "p-5 sm:p-6 cursor-pointer",
        "transition-[border-color,background-color,transform,box-shadow] duration-200",
        "hover:border-[var(--color-border-strong)] hover:-translate-y-0.5",
        "hover:shadow-[0_8px_28px_-12px_rgba(0,0,0,0.55)]",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-neon-cyan)]/60",
      )}
    >
      {/* Atmospheric accent strip — left edge glow, anchored to the
          service color so the user can scan by category at a glance. */}
      <span
        aria-hidden
        className="absolute inset-y-5 left-0 w-[3px] rounded-full"
        style={{
          background: `linear-gradient(180deg, ${accent}, transparent 90%)`,
          boxShadow: `0 0 12px ${accent}55`,
        }}
      />

      {/* ── Hero row: emoji + title + status ────────────────────── */}
      <div className="flex items-start gap-4 sm:gap-5">
        <EmojiTile emoji={order.service.coverEmoji} accent={accent} />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-white/55">
                {order.service.game} · {order.service.type}
              </div>
              <h3
                className="mt-1.5 text-lg sm:text-xl text-white tracking-tight truncate"
                style={{
                  fontFamily: "var(--font-archivo)",
                  letterSpacing: "-0.01em",
                  textShadow: `0 1px 14px ${accent}22`,
                }}
              >
                {order.service.title}
              </h3>
              <div className="mt-1.5 text-sm text-white/75 truncate">
                <span className="font-mono">{order.ranks.from}</span>
                <span className="mx-2 text-white/35">→</span>
                <span className="font-mono text-white">{order.ranks.to}</span>
              </div>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>
        </div>
      </div>

      {/* ── Description spec row ─────────────────────────────────
           Three glanceable facts — region, queue, ETA — so the buyer
           sees exactly *what* they purchased without opening the drawer. */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <SpecTile
          icon={MapPin}
          label="Region"
          value={order.options.region}
        />
        <SpecTile
          icon={Star}
          label="Queue"
          value={order.options.queue}
        />
        <SpecTile
          icon={Clock}
          label="ETA"
          value={fmtEta(order.sla.etaHours)}
        />
      </div>

      {/* ── Progress (only when relevant) ─────────────────────── */}
      {isActive && (
        <div className="mt-4">
          <div className="h-1.5 rounded-full overflow-hidden bg-[var(--color-bg-panel-elevated)]">
            <div
              className="h-full transition-[width] duration-500"
              style={{
                width: `${Math.max(2, progressPct)}%`,
                background: `linear-gradient(90deg, ${accent}, var(--color-neon-cyan))`,
                boxShadow: `0 0 10px ${accent}`,
              }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono">
            <span className="text-white/55 tabular-nums">{progressPct}%</span>
            {etaText && (
              <span className="text-white/75 tabular-nums">{etaText}</span>
            )}
          </div>
        </div>
      )}

      {/* ── Bottom row: booster + price + chevron ─────────────── */}
      <div className="mt-5 pt-4 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-3">
        <BoosterStrip
          handle={order.booster.handle}
          rating={order.booster.rating}
        />

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right leading-tight">
            <div
              className="text-base sm:text-lg text-white tabular-nums"
              style={{
                fontFamily: "var(--font-archivo)",
                letterSpacing: "-0.01em",
              }}
            >
              {formatPrice(order.pricing.amount, order.pricing.currency)}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/45 mt-0.5">
              {formatOrderId(order.id)} · {placedAgo}
            </div>
          </div>
          <ChevronRight className="size-4 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-white/75" />
        </div>
      </div>
    </button>
  );
}

// ── Hero emoji tile ───────────────────────────────────────────────

function EmojiTile({ emoji, accent }: { emoji: string; accent: string }) {
  return (
    <div className="relative shrink-0">
      <span
        aria-hidden
        className="grid place-items-center size-16 sm:size-20 rounded-2xl text-4xl sm:text-5xl"
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accent}33, ${accent}0a 70%)`,
          border: `1px solid ${accent}45`,
          boxShadow: `0 0 28px ${accent}25, inset 0 1px 0 rgb(255 255 255 / 8%)`,
        }}
      >
        {emoji}
      </span>
      {/* subtle bottom shadow grounds the tile against the card */}
      <span
        aria-hidden
        className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full blur-md"
        style={{ background: `${accent}55` }}
      />
    </div>
  );
}

// ── Single-fact spec tile ─────────────────────────────────────────

function SpecTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-xl px-3 py-2.5",
        "border border-[var(--color-border-subtle)]",
        "bg-[var(--color-bg-panel-elevated)]/40",
      )}
    >
      <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-white/45">
        <Icon className="size-3 shrink-0" />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white truncate">
        {value}
      </div>
    </div>
  );
}

// ── Booster identity strip ────────────────────────────────────────

function BoosterStrip({
  handle,
  rating,
}: {
  handle: string;
  rating: number;
}) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span
        aria-hidden
        className="grid place-items-center size-8 rounded-full shrink-0 text-xs font-bold text-white"
        style={{
          background: `linear-gradient(135deg, hsl(${hash(handle) % 360} 80% 55%), hsl(${(hash(handle) + 60) % 360} 90% 60%))`,
        }}
      >
        {handle.slice(0, 1).toUpperCase()}
      </span>
      <div className="min-w-0 leading-tight">
        <div className="text-sm font-semibold text-white truncate">
          @{handle}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-white/55">
          <Star className="size-2.5 fill-[var(--color-neon-amber)] text-[var(--color-neon-amber)]" />
          <span className="font-mono tabular-nums">{rating.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────

function fmtEta(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const d = Math.round(hours / 24);
  return `${d}d`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
