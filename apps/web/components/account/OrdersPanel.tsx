"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Inbox,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import { OrderCard } from "@/components/orders/OrderCard";
import { OrderDetailDrawer } from "@/components/orders/OrderDetailDrawer";
import {
  ACTIVE_STATUSES,
  COMPLETED_STATUSES,
  filterOrdersByTab,
  ISSUE_STATUSES,
  type Order,
  type OrderTab,
} from "@/lib/data/orders";
import { cn } from "@/lib/utils/cn";

const TABS: Array<{ value: OrderTab; label: string; iconLabel?: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "issues", label: "Issues" },
];

/**
 * Authenticated orders content. Mounted by both the standalone /account/orders
 * page and the consolidated /account/settings page tab.
 */
export function OrdersPanel() {
  const [tab, setTab] = useState<OrderTab>("all");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const orders = useOrders();

  const counts = useMemo(() => {
    return {
      all: orders.length,
      active: orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
      completed: orders.filter((o) => COMPLETED_STATUSES.includes(o.status))
        .length,
      issues: orders.filter((o) => ISSUE_STATUSES.includes(o.status)).length,
    };
  }, [orders]);

  const stats = useMemo(() => {
    const totalSpent = orders
      .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
      .reduce((sum, o) => sum + o.pricing.amount, 0);
    return {
      totalSpent,
      activeCount: counts.active,
      completedCount: counts.completed,
      unreadMessages: orders.reduce((sum, o) => sum + o.unreadMessages, 0),
    };
  }, [orders, counts.active, counts.completed]);

  const visible = useMemo(
    () => filterOrdersByTab(orders, tab),
    [orders, tab],
  );

  return (
    <div className="space-y-6">
      <StatRow
        totalSpent={stats.totalSpent}
        activeCount={stats.activeCount}
        completedCount={stats.completedCount}
        unreadMessages={stats.unreadMessages}
      />

      <Tabs current={tab} counts={counts} onChange={setTab} />

      {visible.length === 0 ? (
        <EmptyState tab={tab} />
      ) : (
        <ul className="space-y-3">
          {visible.map((o) => (
            <li key={o.id}>
              <OrderCard order={o} onOpen={setActiveOrder} />
            </li>
          ))}
        </ul>
      )}

      <OrderDetailDrawer
        order={activeOrder}
        onClose={() => setActiveOrder(null)}
      />
    </div>
  );
}

// ── Stats ──────────────────────────────────────────────────────

function StatRow({
  totalSpent,
  activeCount,
  completedCount,
  unreadMessages,
}: {
  totalSpent: number;
  activeCount: number;
  completedCount: number;
  unreadMessages: number;
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Stat
        label="Total spent"
        value={`$${totalSpent.toFixed(2)}`}
        sub="Across all orders"
        accent="cyan"
        icon={Wallet}
      />
      <Stat
        label="Active"
        value={String(activeCount)}
        sub="Currently in flight"
        accent="magenta"
        icon={Sparkles}
      />
      <Stat
        label="Completed"
        value={String(completedCount)}
        sub="Successfully delivered"
        accent="success"
        icon={ShieldCheck}
      />
      <Stat
        label="Unread"
        value={String(unreadMessages)}
        sub="Messages from boosters"
        accent="amber"
        icon={Inbox}
        pulse={unreadMessages > 0}
      />
    </div>
  );
}

const STAT_ACCENT: Record<string, string> = {
  cyan: "var(--color-neon-cyan)",
  magenta: "var(--color-neon-magenta)",
  amber: "var(--color-neon-amber)",
  success: "var(--color-success)",
};

function Stat({
  label,
  value,
  sub,
  accent,
  icon: Icon,
  pulse,
}: {
  label: string;
  value: string;
  sub: string;
  accent: keyof typeof STAT_ACCENT;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  pulse?: boolean;
}) {
  const c = STAT_ACCENT[accent];
  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55">
          {label}
        </span>
        <span
          aria-hidden
          className="grid place-items-center size-8 rounded-full"
          style={{
            background: `${c}1a`,
            border: `1px solid ${c}55`,
            boxShadow: pulse ? `0 0 14px ${c}` : undefined,
          }}
        >
          <Icon className="size-3.5" style={{ color: c }} />
        </span>
      </div>
      <div
        className="mt-2 text-2xl text-white tabular-nums"
        style={{
          fontFamily: "var(--font-archivo)",
          letterSpacing: "-0.01em",
          textShadow: pulse ? `0 0 16px ${c}` : undefined,
        }}
      >
        {value}
      </div>
      <div className="text-[11px] text-white/55 mt-0.5">{sub}</div>
    </div>
  );
}

// ── Tabs ───────────────────────────────────────────────────────

function Tabs({
  current,
  counts,
  onChange,
}: {
  current: OrderTab;
  counts: Record<OrderTab, number>;
  onChange: (t: OrderTab) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--color-border-subtle)] pb-3">
      {TABS.map((t) => {
        const active = current === t.value;
        const count = counts[t.value];
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 h-9 rounded-full",
              "text-sm font-medium cursor-pointer",
              "transition-[border-color,background-color,color]",
              active
                ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10 text-white border"
                : "border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 text-white/70 hover:text-white hover:border-[var(--color-border-strong)]",
            )}
          >
            {t.label}
            <span
              className={cn(
                "min-w-[20px] h-5 px-1.5 rounded-full grid place-items-center text-[10px] font-mono tabular-nums",
                active
                  ? "bg-[var(--color-neon-cyan)] text-[var(--color-text-inverse)]"
                  : "bg-white/5 text-white/55",
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────

function EmptyState({ tab }: { tab: OrderTab }) {
  const messages: Record<OrderTab, { title: string; sub: string; cta: string }> = {
    all: {
      title: "No orders yet",
      sub: "When you commission a boost, it'll show up here with live progress.",
      cta: "Browse boosts",
    },
    active: {
      title: "Nothing in flight",
      sub: "All your orders are wrapped up. Time to climb again?",
      cta: "Find a boost",
    },
    completed: {
      title: "No completed boosts yet",
      sub: "Your finished orders will land here once escrow releases.",
      cta: "Browse boosts",
    },
    issues: {
      title: "No issues — clean slate",
      sub: "Disputes, refunds, and cancellations would show up here.",
      cta: "Browse boosts",
    },
  };
  const msg = messages[tab];
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-10 md:p-14 text-center">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-5">
        <ShoppingBag className="size-6 text-[var(--color-neon-cyan)]" />
      </div>
      <h2
        className="text-2xl text-white tracking-tight"
        style={{ fontFamily: "var(--font-archivo)", letterSpacing: "-0.01em" }}
      >
        {msg.title}
      </h2>
      <p className="mt-2 text-white/65 max-w-md mx-auto text-sm">{msg.sub}</p>
      <div className="mt-6">
        <Link
          href="/boosts/games"
          className={cn(
            "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full",
            "text-sm font-semibold text-[var(--color-text-inverse)] cursor-pointer",
            "bg-[var(--color-neon-cyan)] hover:brightness-110 active:scale-[0.98]",
            "transition-[filter,transform] duration-150",
          )}
        >
          {msg.cta}
        </Link>
      </div>
    </div>
  );
}
