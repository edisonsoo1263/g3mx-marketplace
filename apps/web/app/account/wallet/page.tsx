"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpFromLine,
  CheckCircle2,
  Coins,
  ExternalLink,
  Lock,
  Wallet,
} from "lucide-react";
import {
  formatUnits,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { base, baseSepolia } from "viem/chains";
import {
  useChainId,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { PixelBadge } from "@/components/ui/PixelBadge";
import { useAuth } from "@/hooks/useAuth";
import {
  USDC_DEFAULT_DECIMALS,
  useUsdcBalanceOnCurrentChain,
} from "@/lib/contracts/usdc";
import {
  G3MX_VAULT_ABI,
  VAULT_ADDRESS,
  useVaultBalance,
  useVaultWithdrawFeeBps,
} from "@/lib/contracts/vault";
import { cn } from "@/lib/utils/cn";

// Note: cn is imported from the project's class-merge util; used in
// SummaryRow below to toggle the bold variant.

/**
 * /account/wallet — buyer + seller wallet panel.
 *
 * Two views of the same wallet:
 *   1. Spendable USDC on the connected chain (the buyer-facing balance)
 *   2. Vault credit — internal G3MXVault.balanceOf for the seller side,
 *      accrued every time a buyer confirms one of their orders
 *
 * The Withdraw form pulls vault credit out to the wallet via
 * vault.withdraw(amount). Fee is read live from the contract
 * (withdrawFeeBps) so the "you receive" preview always matches reality.
 */
export default function MyWalletPage() {
  const { user, isReady, isAuthenticated, loginWithWallet } = useAuth();

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-4" /> Back home
        </Link>

        <header className="space-y-3">
          <PixelBadge tone="cyan">
            <Wallet className="size-3" /> Wallet
          </PixelBadge>
          <h1
            className="font-display font-black tracking-tight text-white"
            style={{ fontSize: "var(--text-display)", lineHeight: 1.05 }}
          >
            My Wallet
          </h1>
          <p className="text-white/70 max-w-2xl">
            Your spendable USDC and the vault credit you&apos;ve earned from
            completed boosts. Withdraw to your wallet whenever you like.
          </p>
        </header>

        {!isReady ? (
          <SkeletonState />
        ) : !isAuthenticated || !user ? (
          <ConnectGate
            onConnect={() => loginWithWallet().catch(() => undefined)}
          />
        ) : (
          <WalletPanel
            address={user.walletAddress as Address | undefined}
          />
        )}
      </main>
      <Footer />
    </>
  );
}

// ── Connected wallet panel ─────────────────────────────────────

function WalletPanel({ address }: { address: Address | undefined }) {
  const chainId = useChainId();
  const { data: usdcRaw, refetch: refetchUsdc } =
    useUsdcBalanceOnCurrentChain(address);
  const { data: vaultRaw, refetch: refetchVault } = useVaultBalance(address);
  const { data: feeBpsRaw } = useVaultWithdrawFeeBps();

  const usdcBalance = usdcRaw as bigint | undefined;
  const vaultBalance = vaultRaw as bigint | undefined;
  // Default to 1% (100 bps) while the on-chain read is in flight — matches
  // the deployed default in G3MXVault.sol; never silently wrong because the
  // value is reconciled on the next render.
  const feeBps = feeBpsRaw !== undefined ? Number(feeBpsRaw) : 100;

  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<Hex | null>(null);

  const { writeContractAsync, isPending: isSigning } = useWriteContract();
  const { isLoading: isConfirming, data: receipt } =
    useWaitForTransactionReceipt({ hash: txHash ?? undefined });

  // When a withdraw confirms, refetch both balances + clear the form.
  useEffect(() => {
    if (receipt && receipt.status === "success") {
      void refetchUsdc();
      void refetchVault();
      setAmount("");
    }
  }, [receipt, refetchUsdc, refetchVault]);

  const parsedAmount = useMemo<bigint>(() => {
    const trimmed = amount.trim();
    if (!trimmed) return 0n;
    try {
      return parseUnits(trimmed, USDC_DEFAULT_DECIMALS);
    } catch {
      return 0n;
    }
  }, [amount]);

  const validAmount =
    parsedAmount > 0n &&
    (vaultBalance === undefined || parsedAmount <= vaultBalance);

  const feeAmount = (parsedAmount * BigInt(feeBps)) / 10_000n;
  const receiveAmount = parsedAmount - feeAmount;
  const vaultUnconfigured = VAULT_ADDRESS === "0x";

  function handleMax() {
    if (vaultBalance === undefined || vaultBalance === 0n) return;
    setAmount(formatUnits(vaultBalance, USDC_DEFAULT_DECIMALS));
  }

  async function handleWithdraw(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setTxHash(null);
    if (vaultUnconfigured) {
      setError(
        "Vault address not configured. Set NEXT_PUBLIC_VAULT_ADDRESS to enable withdrawals.",
      );
      return;
    }
    if (!validAmount) {
      setError("Enter a positive amount up to your vault credit.");
      return;
    }
    try {
      const hash = await writeContractAsync({
        address: VAULT_ADDRESS,
        abi: G3MX_VAULT_ABI,
        functionName: "withdraw",
        args: [parsedAmount],
      });
      setTxHash(hash);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Withdraw failed.";
      // Trim the long wagmi stack noise for the inline error display.
      setError(msg.split("\n")[0] ?? "Withdraw failed.");
    }
  }

  const isPending = isSigning || isConfirming;
  const success = receipt?.status === "success";

  return (
    <div className="space-y-5">
      {/* Balance cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <BalanceCard
          title="Wallet"
          subtitle="Spendable USDC on the connected chain"
          value={usdcBalance}
          icon={Wallet}
          accent="var(--color-neon-cyan)"
        />
        <BalanceCard
          title="Vault credit"
          subtitle="From completed boosts — withdraw any time"
          value={vaultBalance}
          icon={Coins}
          accent="var(--color-neon-amber)"
        />
      </div>

      {/* Withdraw form */}
      <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-5 sm:p-6 space-y-4">
        <header className="flex items-center gap-2.5">
          <span className="grid place-items-center size-8 rounded-md border border-[var(--color-neon-amber)]/40 bg-[var(--color-neon-amber)]/10">
            <ArrowUpFromLine className="size-4 text-[var(--color-neon-amber)]" />
          </span>
          <div className="leading-tight">
            <h2 className="text-sm font-semibold text-white">Withdraw</h2>
            <p className="text-xs text-white/60">
              Move vault credit back to your wallet. The vault deducts the
              network fee on settlement.
            </p>
          </div>
        </header>

        <form onSubmit={handleWithdraw} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="withdraw-amount"
                className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/55"
              >
                Amount
              </label>
              <button
                type="button"
                onClick={handleMax}
                disabled={vaultBalance === undefined || vaultBalance === 0n}
                className="text-[10px] font-mono uppercase tracking-[0.22em] text-[var(--color-neon-amber)] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Max
              </button>
            </div>
            <div className="relative">
              <input
                id="withdraw-amount"
                type="number"
                min={0}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                disabled={isPending}
                className="w-full h-12 pl-4 pr-20 rounded-lg outline-none text-base text-white tabular-nums border bg-[var(--color-bg-deep)]/80 border-[var(--color-border-subtle)] focus:border-[var(--color-neon-amber)] focus:shadow-[0_0_0_3px_rgba(250,204,21,0.15)] transition-[border-color,box-shadow] disabled:opacity-60"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-mono uppercase tracking-[0.15em] text-white/55 pointer-events-none">
                USDC
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-deep)]/60 p-3 space-y-1.5">
            <SummaryRow
              label="Withdraw amount"
              value={formatUsd(parsedAmount)}
            />
            <SummaryRow
              label={`Network fee (${(feeBps / 100).toFixed(2)}%)`}
              value={`−${formatUsd(feeAmount)}`}
            />
            <div className="h-px bg-[var(--color-border-subtle)] my-1" />
            <SummaryRow
              label="You receive"
              value={formatUsd(receiveAmount)}
              bold
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-[var(--color-danger)]">
              <AlertCircle className="size-3.5 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {vaultUnconfigured && (
            <div className="flex items-start gap-2 text-xs text-[var(--color-neon-amber)]">
              <AlertCircle className="size-3.5 mt-0.5 shrink-0" />
              <span>
                Vault not configured in this environment yet — withdraw will be
                live once <code className="font-mono">NEXT_PUBLIC_VAULT_ADDRESS</code> is set.
              </span>
            </div>
          )}

          <Button
            size="lg"
            type="submit"
            loading={isPending}
            disabled={!validAmount || isPending || vaultUnconfigured}
            className="w-full"
          >
            {success ? (
              <>
                <CheckCircle2 className="size-4" /> Withdrawn
              </>
            ) : (
              <>
                <ArrowUpFromLine className="size-4" />
                {isSigning
                  ? "Confirm in wallet…"
                  : isConfirming
                    ? "Confirming on-chain…"
                    : "Withdraw"}
              </>
            )}
          </Button>

          {txHash && (
            <a
              href={getTxExplorerUrl(chainId, txHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 hover:text-white transition-colors"
            >
              View tx <ExternalLink className="size-3" />
            </a>
          )}
        </form>
      </section>
    </div>
  );
}

// ── Balance card ───────────────────────────────────────────────

function BalanceCard({
  title,
  subtitle,
  value,
  icon: Icon,
  accent,
}: {
  title: string;
  subtitle: string;
  value: bigint | undefined;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
}) {
  const formatted = value === undefined ? "—" : formatUsd(value);
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-5">
      <header className="flex items-center gap-2.5 mb-3">
        <span
          className="grid place-items-center size-8 rounded-md shrink-0"
          style={{ background: `${accent}15`, border: `1px solid ${accent}55` }}
        >
          <Icon className="size-4" style={{ color: accent }} />
        </span>
        <div className="leading-tight min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/55">
            {title}
          </div>
          <div className="text-xs text-white/60 truncate">{subtitle}</div>
        </div>
      </header>
      <div className="font-display text-3xl font-black text-white tabular-nums leading-none">
        {formatted}
      </div>
      <div className="mt-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/40">
        USDC
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-white/65">{label}</span>
      <span
        className={cn("tabular-nums", bold ? "text-white font-semibold" : "text-white/85")}
      >
        {value}
      </span>
    </div>
  );
}

// ── Unauthenticated / loading states ────────────────────────────

function ConnectGate({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/60 p-10 md:p-14 text-center max-w-2xl mx-auto">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-[var(--color-bg-panel-elevated)] border border-[var(--color-border-subtle)] mb-5">
        <Lock className="size-6 text-[var(--color-neon-cyan)]" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">
        Sign in to see your wallet
      </h2>
      <p className="mt-2 text-white/70 max-w-md mx-auto">
        Your USDC balance and vault credit live behind your wallet or social
        login.
      </p>
      <div className="mt-7">
        <Button size="lg" onClick={onConnect}>
          Connect wallet or social
        </Button>
      </div>
    </div>
  );
}

function SkeletonState() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-[140px] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
        <div className="h-[140px] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
      </div>
      <div className="h-[280px] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel)]/40 animate-pulse" />
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────────

/**
 * Two-decimal USD formatting. Always uses USDC's 6 decimals to parse the
 * bigint — the underlying display surface always renders `$X.YY`.
 */
function formatUsd(value: bigint): string {
  const formatted = formatUnits(value, USDC_DEFAULT_DECIMALS);
  const n = Number(formatted);
  if (!Number.isFinite(n)) return "$0.00";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getTxExplorerUrl(chainId: number, hash: Hex): string {
  switch (chainId) {
    case base.id:
      return `https://basescan.org/tx/${hash}`;
    case baseSepolia.id:
      return `https://sepolia.basescan.org/tx/${hash}`;
    default:
      return `https://basescan.org/tx/${hash}`;
  }
}
