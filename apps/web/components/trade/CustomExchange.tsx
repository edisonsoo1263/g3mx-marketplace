"use client";

import { useMemo, useState } from "react";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import { ArrowDown, ChevronDown, Loader2, Wallet, Zap } from "lucide-react";
import { NetworkIcon } from "@web3icons/react/dynamic";
import type { Token } from "@lifi/sdk";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/hooks/useAuth";
import { useTradeQuote } from "@/hooks/trade/useTradeQuote";
import { useTokenBalances } from "@/hooks/trade/useTokenBalances";
import {
  DEFAULT_TRADE_CHAIN_ID,
  getTradeChain,
  type TradeChain,
} from "@/lib/trade/chains";
import {
  deriveRate,
  formatDuration,
  formatUsd,
  fromSmallestUnit,
  sumUsd,
  toSmallestUnit,
} from "@/lib/trade/format";
import { ChainTokenSelect } from "./ChainTokenSelect";

const SLIPPAGE = 0.005; // 0.5%

interface SideState {
  chainId: number;
  token: Token | null;
}

/**
 * G3MX custom Exchange — a hand-built swap surface on the LI.FI SDK (no
 * @lifi/widget). Live quotes; on-chain execution is the next phase. Styled to
 * the cyberpunk-terminal direction of the /trade page.
 */
export function CustomExchange() {
  const { address } = useAccount();
  const { isAuthenticated, loginWithWallet } = useAuth();

  const [from, setFrom] = useState<SideState>({
    chainId: DEFAULT_TRADE_CHAIN_ID,
    token: null,
  });
  const [to, setTo] = useState<SideState>({
    chainId: DEFAULT_TRADE_CHAIN_ID,
    token: null,
  });
  const [amount, setAmount] = useState("");
  const [picker, setPicker] = useState<"from" | "to" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fromAmountRaw = useMemo(
    () => (from.token ? toSmallestUnit(amount, from.token.decimals) : undefined),
    [amount, from.token],
  );

  const { data: balances } = useTokenBalances(
    address,
    from.token ? [from.token] : [],
  );
  const fromBalance = balances?.[0]?.amount as bigint | undefined;

  const quote = useTradeQuote({
    fromChain: from.chainId,
    toChain: to.chainId,
    fromToken: from.token?.address,
    toToken: to.token?.address,
    fromAmount: fromAmountRaw,
    fromAddress: address,
    slippage: SLIPPAGE,
  });

  function handleFlip() {
    setFrom(to);
    setTo(from);
    setAmount("");
    setNotice(null);
  }

  function handleSelectToken(token: Token) {
    setNotice(null);
    if (picker === "from") setFrom({ chainId: token.chainId, token });
    else if (picker === "to") setTo({ chainId: token.chainId, token });
  }

  function handleSelectChain(chainId: number) {
    // Switching chain clears the token on that side (it belongs to a chain).
    if (picker === "from") setFrom({ chainId, token: null });
    else if (picker === "to") setTo({ chainId, token: null });
  }

  function handleMax() {
    if (fromBalance === undefined || !from.token) return;
    setAmount(formatUnits(fromBalance, from.token.decimals));
  }

  const estimate = quote.data?.estimate;
  const toDisplay =
    estimate && to.token
      ? fromSmallestUnit(estimate.toAmount, to.token.decimals)
      : "0";

  return (
    <div className="w-full max-w-[460px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2
          className="text-2xl text-white tracking-tight"
          style={{ fontFamily: "var(--font-archivo)", letterSpacing: "-0.01em" }}
        >
          Exchange
        </h2>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
          <span
            aria-hidden
            className="size-1.5 rounded-full bg-[var(--color-success)]"
            style={{ boxShadow: "0 0 8px var(--color-success)" }}
          />
          {SLIPPAGE * 100}% slippage
        </span>
      </div>

      {/* From card */}
      <TradeCard label="From">
        <div className="flex items-center justify-between gap-3">
          <AmountInput
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setNotice(null);
            }}
            usd={estimate?.fromAmountUSD}
          />
          <TokenButton
            token={from.token}
            chain={getTradeChain(from.chainId)}
            onClick={() => setPicker("from")}
          />
        </div>
        <BalanceRow
          balance={fromBalance}
          token={from.token}
          onMax={handleMax}
        />
      </TradeCard>

      {/* Flip */}
      <div className="relative h-0 flex justify-center">
        <button
          type="button"
          onClick={handleFlip}
          aria-label="Flip direction"
          className={cn(
            "absolute -translate-y-1/2 grid place-items-center size-10 rounded-xl z-10 cursor-pointer",
            "border-2 border-[var(--color-bg-panel)] bg-[var(--color-bg-panel-elevated)]",
            "text-white/80 hover:text-[var(--color-neon-cyan)] hover:rotate-180",
            "transition-[transform,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          )}
        >
          <ArrowDown className="size-4" />
        </button>
      </div>

      {/* To card */}
      <TradeCard label="To">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div
              className={cn(
                "text-3xl tabular-nums leading-none truncate",
                estimate ? "text-white" : "text-white/30",
              )}
              style={{ fontFamily: "var(--font-archivo)" }}
            >
              {quote.isFetching && !estimate ? (
                <Loader2 className="size-6 animate-spin text-white/40" />
              ) : (
                toDisplay
              )}
            </div>
            <div className="mt-1.5 text-xs text-white/45 h-4">
              {estimate?.toAmountUSD ? formatUsd(estimate.toAmountUSD) : ""}
            </div>
          </div>
          <TokenButton
            token={to.token}
            chain={getTradeChain(to.chainId)}
            onClick={() => setPicker("to")}
          />
        </div>
      </TradeCard>

      {/* Quote detail */}
      {estimate && from.token && to.token && fromAmountRaw && (
        <QuoteDetail
          rate={deriveRate(
            fromAmountRaw,
            from.token.decimals,
            estimate.toAmount,
            to.token.decimals,
          )}
          fromSymbol={from.token.symbol}
          toSymbol={to.token.symbol}
          gasUsd={sumUsd(estimate.gasCosts)}
          feeUsd={sumUsd(estimate.feeCosts)}
          eta={formatDuration(estimate.executionDuration)}
          via={quote.data?.toolDetails?.name ?? quote.data?.tool}
          minReceived={fromSmallestUnit(
            estimate.toAmountMin,
            to.token.decimals,
          )}
        />
      )}

      {/* Action */}
      <div className="mt-4">
        <ActionButton
          isAuthenticated={isAuthenticated}
          hasAddress={Boolean(address)}
          hasTokens={Boolean(from.token && to.token)}
          hasAmount={Boolean(fromAmountRaw)}
          quoteLoading={quote.isFetching && !estimate}
          quoteError={quote.isError}
          quoteReady={Boolean(estimate)}
          onConnect={() => loginWithWallet().catch(() => undefined)}
          onSwap={() =>
            setNotice(
              "Route locked in. On-chain execution lands in the next update — your quote above is live.",
            )
          }
        />
        {notice && (
          <p className="mt-2.5 text-xs text-[var(--color-neon-cyan)]/90 text-center leading-relaxed">
            {notice}
          </p>
        )}
      </div>

      {/* Attribution — LI.FI terms */}
      <div className="mt-4 text-center text-[10px] font-mono uppercase tracking-[0.25em] text-white/35">
        Routing by LI.FI
      </div>

      <ChainTokenSelect
        open={picker !== null}
        side={picker ?? "from"}
        chainId={picker === "to" ? to.chainId : from.chainId}
        onClose={() => setPicker(null)}
        onSelectChain={handleSelectChain}
        onSelectToken={handleSelectToken}
      />
    </div>
  );
}

// ── Pieces ─────────────────────────────────────────────────────

function TradeCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-deep)]/60 p-4 sm:p-5">
      <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/45 mb-2.5">
        {label}
      </div>
      {children}
    </section>
  );
}

function AmountInput({
  value,
  onChange,
  usd,
}: {
  value: string;
  onChange: (v: string) => void;
  usd: string | undefined;
}) {
  return (
    <div className="min-w-0 flex-1">
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          // Allow only a decimal number.
          if (v === "" || /^\d*\.?\d*$/.test(v)) onChange(v);
        }}
        placeholder="0"
        aria-label="Amount to send"
        className="w-full bg-transparent outline-none text-3xl text-white tabular-nums leading-none placeholder:text-white/30"
        style={{ fontFamily: "var(--font-archivo)" }}
      />
      <div className="mt-1.5 text-xs text-white/45 h-4">
        {usd ? formatUsd(usd) : ""}
      </div>
    </div>
  );
}

function TokenButton({
  token,
  chain,
  onClick,
}: {
  token: Token | null;
  chain: TradeChain | undefined;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 h-11 pl-1.5 pr-3 rounded-full shrink-0 cursor-pointer",
        "border border-[var(--color-border-strong)] bg-[var(--color-bg-panel-elevated)]/70",
        "hover:border-[var(--color-neon-cyan)]/50 transition-colors",
      )}
    >
      {token ? (
        <span className="relative shrink-0">
          {token.logoURI ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={token.logoURI}
              alt=""
              className="size-8 rounded-full bg-[var(--color-bg-panel)]"
            />
          ) : (
            <span className="grid place-items-center size-8 rounded-full bg-[var(--color-bg-panel)] text-[10px] font-bold text-white/70">
              {token.symbol.slice(0, 3)}
            </span>
          )}
          {chain && (
            <span className="absolute -bottom-0.5 -right-0.5 grid place-items-center size-4 rounded-full overflow-hidden border border-[var(--color-bg-panel)] bg-[var(--color-bg-panel)]">
              <NetworkIcon name={chain.networkIcon} size={12} variant="branded" />
            </span>
          )}
        </span>
      ) : (
        <span className="grid place-items-center size-8 rounded-full bg-[var(--color-bg-panel)] text-white/40">
          <Zap className="size-4" />
        </span>
      )}
      <span
        className={cn(
          "text-sm font-semibold",
          token ? "text-white" : "text-white/70",
        )}
      >
        {token ? token.symbol : "Select"}
      </span>
      <ChevronDown className="size-4 text-white/50" />
    </button>
  );
}

function BalanceRow({
  balance,
  token,
  onMax,
}: {
  balance: bigint | undefined;
  token: Token | null;
  onMax: () => void;
}) {
  if (!token) return <div className="mt-2.5 h-4" />;
  const has = balance !== undefined && balance > 0n;
  return (
    <div className="mt-2.5 flex items-center justify-between text-xs">
      <span className="text-white/45 font-mono">
        Balance:{" "}
        <span className="text-white/70">
          {balance !== undefined
            ? fromSmallestUnit(balance, token.decimals)
            : "—"}
        </span>
      </span>
      {has && (
        <button
          type="button"
          onClick={onMax}
          className="font-mono uppercase tracking-[0.18em] text-[var(--color-neon-cyan)] hover:brightness-110 cursor-pointer"
        >
          Max
        </button>
      )}
    </div>
  );
}

function QuoteDetail({
  rate,
  fromSymbol,
  toSymbol,
  gasUsd,
  feeUsd,
  eta,
  via,
  minReceived,
}: {
  rate: string;
  fromSymbol: string;
  toSymbol: string;
  gasUsd: number;
  feeUsd: number;
  eta: string;
  via: string | undefined;
  minReceived: string;
}) {
  return (
    <div className="mt-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 p-3.5 space-y-2 text-xs">
      <Row label="Rate">
        <span className="text-white/85 font-mono">
          1 {fromSymbol} = {rate} {toSymbol}
        </span>
      </Row>
      <Row label="Network fee">
        <span className="text-white/85 font-mono">{formatUsd(gasUsd)}</span>
      </Row>
      <Row label="Provider fee">
        <span className="text-white/85 font-mono">{formatUsd(feeUsd)}</span>
      </Row>
      <Row label="Est. time">
        <span className="text-white/85 font-mono">{eta}</span>
      </Row>
      <Row label="Min received">
        <span className="text-white/85 font-mono">
          {minReceived} {toSymbol}
        </span>
      </Row>
      {via && (
        <Row label="Route">
          <span className="text-white/85">{via}</span>
        </Row>
      )}
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-white/50">{label}</span>
      {children}
    </div>
  );
}

function ActionButton({
  isAuthenticated,
  hasAddress,
  hasTokens,
  hasAmount,
  quoteLoading,
  quoteError,
  quoteReady,
  onConnect,
  onSwap,
}: {
  isAuthenticated: boolean;
  hasAddress: boolean;
  hasTokens: boolean;
  hasAmount: boolean;
  quoteLoading: boolean;
  quoteError: boolean;
  quoteReady: boolean;
  onConnect: () => void;
  onSwap: () => void;
}) {
  const base = cn(
    "w-full inline-flex items-center justify-center gap-2.5 h-14 rounded-2xl",
    "text-base font-bold transition-[filter,transform,opacity] duration-150",
  );
  const primary = cn(
    base,
    "text-[var(--color-text-inverse)] cursor-pointer",
    "bg-[var(--color-neon-cyan)] hover:brightness-110 active:scale-[0.985]",
    "shadow-[0_4px_24px_oklch(78%_0.18_200/28%)]",
  );
  const disabled = cn(base, "bg-[var(--color-bg-panel-elevated)] text-white/45 cursor-not-allowed");

  if (!isAuthenticated || !hasAddress) {
    return (
      <button type="button" onClick={onConnect} className={primary}>
        <Wallet className="size-5" /> Connect wallet
      </button>
    );
  }
  if (!hasTokens) {
    return <button type="button" disabled className={disabled}>Select tokens</button>;
  }
  if (!hasAmount) {
    return <button type="button" disabled className={disabled}>Enter an amount</button>;
  }
  if (quoteError) {
    return <button type="button" disabled className={disabled}>No route found</button>;
  }
  if (quoteLoading) {
    return (
      <button type="button" disabled className={disabled}>
        <Loader2 className="size-5 animate-spin" /> Finding best route…
      </button>
    );
  }
  if (quoteReady) {
    return (
      <button type="button" onClick={onSwap} className={primary}>
        <Zap className="size-5" /> Swap
      </button>
    );
  }
  return <button type="button" disabled className={disabled}>Enter an amount</button>;
}
