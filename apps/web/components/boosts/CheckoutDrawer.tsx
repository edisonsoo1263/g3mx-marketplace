"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  useAccount,
  useBalance,
  useChainId,
  usePublicClient,
  useReadContract,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import {
  decodeEventLog,
  erc20Abi,
  formatEther,
  maxUint256,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { primaryChain } from "@/lib/auth/wagmi";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Star,
  Tv,
  Wallet,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import { TokenIcon, NetworkIcon } from "@web3icons/react/dynamic";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/hooks/useAuth";
import {
  addOrder,
  buildOrderFromListing,
  gameMeta,
  type CheckoutPayment,
} from "@/lib/data/userOrders";
import { getLadder } from "@/lib/data/ranks";
import type { BoostListing } from "@/lib/data/boostListings";
import { G3MX_VAULT_ABI, VAULT_ADDRESS } from "@/lib/contracts/vault";
import { USDC_ADDRESS, USDC_DEFAULT_DECIMALS } from "@/lib/contracts/usdc";
import { getTxExplorerUrl } from "@/lib/contracts/explorer";

/**
 * Fallback seller wallet used during Phase 1 of the on-chain rollout.
 * Routes escrow payouts to the platform's deployer address when a listing's
 * `sellerWalletAddress` is not yet populated. Phase 2 makes this field
 * required and populated by SellerWizard at listing creation time.
 */
const DEPLOYER_FALLBACK_SELLER =
  "0xf60D31737aD5f7BF7E022fC618e2AB55D375BAC2" as Address;

/**
 * Minimum ETH balance required to safely cover an approve + createOrder pair
 * at typical Base gas prices. Below this threshold the checkout button is
 * disabled and a clear "top up gas" hint is rendered above the button —
 * instead of letting MetaMask surface a vague "intrinsic gas too low" error
 * after the user has already clicked. 0.0001 ETH is enough for ~6 txs on Base.
 */
const MIN_ETH_FOR_GAS_WEI = 100_000_000_000_000n; // 0.0001 ETH

/** Faucet URL shown to testnet buyers who are out of gas. Empty on mainnet. */
const GAS_TOPUP_URL = primaryChain.testnet
  ? "https://www.alchemy.com/faucets/base-sepolia"
  : "";

interface Props {
  listing: BoostListing | null;
  onClose: () => void;
}

/**
 * Tracks the multi-step on-chain checkout. Each non-terminal state maps to a
 * MetaMask interaction or a pending block confirmation; the footer button
 * label updates per-state so the buyer always knows what's happening.
 */
type Status =
  | "idle"
  | "switching"   // wallet on wrong chain — prompting switch to Base Sepolia
  | "approving"   // first-time USDC.approve(vault) tx pending
  | "locking"     // vault.createOrder tx pending
  | "success"
  | "error";

export function CheckoutDrawer({ listing, onClose }: Props) {
  const reduced = useReducedMotion();
  const router = useRouter();
  const { user, isAuthenticated, loginWithWallet } = useAuth();
  const { address } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const publicClient = usePublicClient({ chainId: primaryChain.id });
  const { writeContractAsync } = useWriteContract();
  // Reactive read of the buyer's current USDC → vault allowance; refetched
  // inside placeOrder() before the approve decision to avoid stale reads.
  const usdcAllowanceRead = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: "allowance",
    args: address ? [address, VAULT_ADDRESS] : undefined,
    query: { enabled: Boolean(address) },
  });
  // Native ETH balance — pre-flight gas check so we never let a buyer click
  // Pay when MetaMask is guaranteed to reject the tx for insufficient gas.
  const ethBalanceRead = useBalance({
    address,
    chainId: primaryChain.id,
    query: { enabled: Boolean(address) },
  });
  const ethBalanceWei = ethBalanceRead.data?.value;
  const ethBalanceFormatted = ethBalanceWei
    ? formatEther(ethBalanceWei)
    : "0";
  // Only flag as insufficient once we have a real reading — never block on a
  // pending or failed balance fetch.
  const hasInsufficientGas =
    Boolean(address) &&
    ethBalanceWei !== undefined &&
    ethBalanceWei < MIN_ETH_FOR_GAS_WEI;
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [vaultTxHash, setVaultTxHash] = useState<Hex | null>(null);
  const [vaultOrderId, setVaultOrderId] = useState<bigint | null>(null);
  const [payment, setPayment] = useState<CheckoutPayment>(PAYMENT_OPTIONS[0]);

  // Reset internal state any time a different listing is loaded into the drawer
  useEffect(() => {
    if (listing) {
      setStatus("idle");
      setErrorMsg(null);
      setOrderId(null);
      setVaultTxHash(null);
      setVaultOrderId(null);
      setPayment(PAYMENT_OPTIONS[0]);
    }
  }, [listing]);

  // Esc to close
  useEffect(() => {
    if (!listing) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listing, onClose]);

  async function placeOrder() {
    if (!listing) return;

    // Require auth — trigger wallet login if not signed in yet.
    if (!isAuthenticated || !user) {
      try {
        await loginWithWallet();
      } catch {
        // user dismissed login modal — leave drawer open
      }
      return;
    }

    // Defense-in-depth: sellers can't buy their own listing. The PriceCard
    // already hides the Buy button in this case, but this guard catches
    // stale drawer state, dev-tool tampering, or any future entry point
    // we forget about — and surfaces a clear error instead of locking the
    // seller's own USDC into their own vault credit.
    if (user.id === listing.boosterAvatarSeed) {
      setStatus("error");
      setErrorMsg("You can't buy your own listing.");
      return;
    }

    // Phase 1 only wires USDC on Base. Other (token, chain) pairs stay
    // UI-only until their vaults ship — guard against any non-USDC option
    // sneaking through.
    if (payment.currency !== "USDC" || payment.chain !== "Base") {
      setStatus("error");
      setErrorMsg(
        `${payment.currency} on ${payment.chain} isn't live yet — please pick USDC on Base.`,
      );
      return;
    }

    if (!address) {
      setStatus("error");
      setErrorMsg("No wallet detected. Sign in with a wallet to continue.");
      return;
    }

    if (!publicClient) {
      setStatus("error");
      setErrorMsg("Base Sepolia RPC unreachable. Try again in a moment.");
      return;
    }

    setErrorMsg(null);
    setVaultTxHash(null);
    setVaultOrderId(null);

    try {
      // 1. Make sure the wallet is on Base Sepolia before any tx.
      if (chainId !== primaryChain.id) {
        setStatus("switching");
        await switchChainAsync({ chainId: primaryChain.id });
      }

      const seller =
        (listing.sellerWalletAddress as Address | undefined) ??
        DEPLOYER_FALLBACK_SELLER;
      const amount = parseUnits(
        listing.priceUsd.toString(),
        USDC_DEFAULT_DECIMALS,
      );

      // 2. Approve the vault to pull USDC if allowance is insufficient.
      // Approve maxUint256 so the buyer only signs this once across all
      // future purchases — standard practice for DEX/escrow integrations.
      const allowanceRead = await usdcAllowanceRead.refetch();
      const currentAllowance = (allowanceRead.data ?? 0n) as bigint;
      if (currentAllowance < amount) {
        setStatus("approving");
        const approveHash = await writeContractAsync({
          address: USDC_ADDRESS,
          abi: erc20Abi,
          functionName: "approve",
          args: [VAULT_ADDRESS, maxUint256],
        });
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }

      // 3. createOrder: locks USDC in the vault, emits OrderCreated.
      setStatus("locking");
      const createHash = await writeContractAsync({
        address: VAULT_ADDRESS,
        abi: G3MX_VAULT_ABI,
        functionName: "createOrder",
        args: [seller, amount],
      });
      setVaultTxHash(createHash);
      const receipt = await publicClient.waitForTransactionReceipt({
        hash: createHash,
      });

      // 4. Parse the on-chain orderId from the OrderCreated event for the
      // success UI and the persisted record. Best-effort: if decoding fails
      // for any log, skip it.
      let decodedVaultOrderId: bigint | null = null;
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({
            abi: G3MX_VAULT_ABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName === "OrderCreated") {
            decodedVaultOrderId = (decoded.args as { orderId: bigint }).orderId;
            setVaultOrderId(decodedVaultOrderId);
            break;
          }
        } catch {
          // log isn't one of our events — ignore
        }
      }

      // 5. Persist the off-chain Order record together with the on-chain
      // coordinates so /account/orders + future seller flows can resolve
      // escrow state directly from G3MXVault.orders(id).
      const order = buildOrderFromListing(
        listing,
        { id: user.id, walletAddress: user.walletAddress },
        payment,
        decodedVaultOrderId !== null
          ? { orderId: decodedVaultOrderId.toString(), txHash: createHash }
          : undefined,
      );
      const ok = await addOrder(order);
      if (!ok) {
        throw new Error(
          `Funds locked on-chain (tx ${createHash}), but we couldn't save the off-chain order. Please contact support with this hash.`,
        );
      }
      setOrderId(order.id);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Could not place order — try again.",
      );
    }
  }

  return (
    <AnimatePresence>
      {listing && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-label="Confirm purchase"
            initial={reduced ? { opacity: 0 } : { x: "100%", opacity: 0.6 }}
            animate={reduced ? { opacity: 1 } : { x: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { x: "100%", opacity: 0.6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "fixed z-[60] flex flex-col",
              "inset-0 sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[460px] lg:w-[520px]",
              "bg-[var(--color-bg-panel)] border-l border-[var(--color-border-strong)]",
              "shadow-[0_24px_64px_rgb(0_0_0_/_60%)] overflow-hidden",
            )}
          >
            <Header onClose={onClose} status={status} />
            {status === "success" && orderId ? (
              <SuccessState
                orderId={orderId}
                vaultOrderId={vaultOrderId}
                vaultTxHash={vaultTxHash}
                onView={() => {
                  onClose();
                  router.push("/account/orders");
                }}
                onClose={onClose}
              />
            ) : (
              <Body
                listing={listing}
                isAuthenticated={isAuthenticated}
                walletShort={shortAddr(user?.walletAddress)}
                status={status}
                errorMsg={errorMsg}
                payment={payment}
                onPaymentChange={setPayment}
                onConfirm={placeOrder}
                hasInsufficientGas={hasInsufficientGas}
                ethBalanceFormatted={ethBalanceFormatted}
              />
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Header ─────────────────────────────────────────────────────

function Header({ onClose, status }: { onClose: () => void; status: Status }) {
  const label =
    status === "success" ? "Order placed" : "Confirm your boost";
  return (
    <header className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-deep)]/60 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          aria-hidden
          className="grid place-items-center size-8 rounded-full shrink-0"
          style={{
            background:
              "linear-gradient(135deg, var(--color-neon-cyan), var(--color-neon-magenta))",
            boxShadow: "0 0 14px oklch(78% 0.18 200 / 45%)",
          }}
        >
          <ShieldCheck className="size-3.5 text-[var(--color-text-inverse)]" />
        </span>
        <div className="leading-tight min-w-0">
          <div className="text-sm font-semibold text-white truncate">{label}</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/55">
            72h escrow protected
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="grid place-items-center size-9 rounded-md text-white/65 hover:text-white hover:bg-[var(--color-bg-panel-elevated)] transition-colors cursor-pointer"
      >
        <X className="size-5" />
      </button>
    </header>
  );
}

// ── Body (idle / submitting / error) ───────────────────────────

interface BodyProps {
  listing: BoostListing;
  isAuthenticated: boolean;
  walletShort: string | null;
  status: Status;
  errorMsg: string | null;
  payment: CheckoutPayment;
  onPaymentChange: (p: CheckoutPayment) => void;
  onConfirm: () => void;
  /** True when the buyer's wallet has less than MIN_ETH_FOR_GAS_WEI. */
  hasInsufficientGas: boolean;
  /** Formatted ETH balance for display in the gas warning. */
  ethBalanceFormatted: string;
}

function Body({
  listing,
  isAuthenticated,
  walletShort,
  status,
  errorMsg,
  payment,
  onPaymentChange,
  onConfirm,
  hasInsufficientGas,
  ethBalanceFormatted,
}: BodyProps) {
  const meta = gameMeta(listing.game);
  const ladder = getLadder(listing.game);
  const fromTier = ladder.tiers[listing.fromIdx];
  const toTier = ladder.tiers[listing.toIdx];
  // Any non-terminal status that's mid-transaction — keeps the button
  // disabled and shows a spinner until the wallet finishes a step.
  const submitting =
    status === "switching" || status === "approving" || status === "locking";
  const accentColor = ACCENT_COLOR[meta.accent];

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Service */}
        <section>
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden
              className="grid place-items-center size-12 rounded-xl text-2xl shrink-0"
              style={{
                background: `${accentColor}1f`,
                border: `1px solid ${accentColor}55`,
                boxShadow: `0 0 24px ${accentColor}25`,
              }}
            >
              {meta.emoji}
            </span>
            <div className="min-w-0 leading-tight pt-0.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55">
                {meta.name} · {listing.serviceType}
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-white">
                {listing.title}
              </h3>
              <div className="mt-1.5 text-sm text-white/75">
                <span className="font-mono">{fromTier?.label}</span>
                <span className="mx-2 text-white/40">→</span>
                <span className="font-mono text-white">{toTier?.label}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Booster */}
        <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/60 p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 mb-2">
            Booster
          </div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="grid place-items-center size-10 rounded-full font-semibold text-white shrink-0"
              style={{
                background: `linear-gradient(135deg, hsl(${hash(listing.boosterTag) % 360} 80% 55%), hsl(${(hash(listing.boosterTag) + 60) % 360} 90% 60%))`,
              }}
            >
              {listing.boosterTag.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-semibold text-white truncate">
                @{listing.boosterTag}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-white/65 mt-0.5">
                <Star className="size-3 fill-[var(--color-neon-amber)] text-[var(--color-neon-amber)]" />
                <span className="font-mono tabular-nums">
                  {listing.boosterRating.toFixed(2)}
                </span>
                <span className="text-white/30">·</span>
                <span>{listing.ordersCompleted.toLocaleString()} done</span>
              </div>
            </div>
          </div>
        </section>

        {/* Options summary */}
        <section>
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 mb-2">
            What you&apos;re getting
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <Stat label="Region" value={listing.region} />
            <Stat label="Queue" value={listing.queueType} />
            <Stat label="ETA" value={fmtEta(listing.etaHours)} icon={Clock} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <ModeChip
              icon={ShieldCheck}
              label="Offline mode"
              on={listing.options.offlineMode}
            />
            <ModeChip
              icon={Tv}
              label="Stream-along"
              on={listing.options.streamSession}
            />
            <ModeChip
              icon={Zap}
              label="Priority queue"
              on={listing.options.priorityQueue}
            />
          </div>
        </section>

        {/* Payment method — bigger cards, visible selected state, clear chain */}
        <section>
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 mb-2.5">
            Pay with
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {PAYMENT_OPTIONS.map((opt) => {
              const active =
                opt.currency === payment.currency && opt.chain === payment.chain;
              const isDisabled = opt.disabled === true;
              return (
                <button
                  key={`${opt.currency}-${opt.chain}`}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (!isDisabled) onPaymentChange(opt);
                  }}
                  className={cn(
                    "relative flex flex-col items-start gap-3 p-3.5 rounded-xl text-left",
                    "border-2 transition-all duration-150",
                    isDisabled
                      ? "cursor-not-allowed opacity-50 border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/30"
                      : active
                        ? "cursor-pointer border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]/10 shadow-[0_0_20px_oklch(78%_0.18_200_/_22%)]"
                        : "cursor-pointer border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/50 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-panel-elevated)]/80 active:scale-[0.985]",
                  )}
                >
                  {/* Top-right indicator: radio dot for selectable, "Soon" pill for disabled */}
                  {isDisabled && opt.comingSoonLabel ? (
                    <span className="absolute top-2.5 right-2.5 text-[9px] font-mono uppercase tracking-[0.18em] text-[var(--color-neon-amber)]/85 border border-[var(--color-neon-amber)]/40 rounded-full px-2 py-0.5">
                      {opt.comingSoonLabel}
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-3 right-3 grid place-items-center size-4 rounded-full border-2 transition-colors",
                        active
                          ? "border-[var(--color-neon-cyan)] bg-[var(--color-neon-cyan)]"
                          : "border-[var(--color-border-strong)] bg-[var(--color-bg-panel)]",
                      )}
                    >
                      {active && (
                        <span className="size-1.5 rounded-full bg-[var(--color-bg-panel)]" />
                      )}
                    </span>
                  )}
                  {/* Token icon with network badge */}
                  <span className="relative shrink-0">
                    <span
                      aria-hidden
                      className="grid place-items-center size-11 rounded-full overflow-hidden"
                      style={{
                        background: `${opt.accent}1f`,
                        border: `1px solid ${opt.accent}55`,
                      }}
                    >
                      <TokenIcon
                        symbol={opt.tokenSymbol}
                        size={34}
                        variant="branded"
                      />
                    </span>
                    <span
                      aria-hidden
                      className="absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full overflow-hidden border-2 border-[var(--color-bg-panel)] bg-[var(--color-bg-panel)]"
                    >
                      <NetworkIcon
                        name={opt.networkName}
                        size={14}
                        variant="branded"
                      />
                    </span>
                  </span>
                  {/* Token + chain labels */}
                  <div className="leading-tight">
                    <div className="text-base font-bold text-white">
                      {opt.currency}
                    </div>
                    <div className="text-[11px] text-white/65 mt-0.5">
                      on{" "}
                      <span className="text-white/85 font-semibold">
                        {opt.chain}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pricing — large, glanceable amount instead of a line-item invoice */}
        <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-gradient-to-br from-[var(--color-bg-panel-elevated)]/80 to-[var(--color-bg-panel-elevated)]/40 p-5">
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55">
            You pay
          </div>
          <div className="mt-2 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-bold text-white tabular-nums leading-none">
              {listing.priceUsd.toFixed(2)}
            </span>
            <span className="text-xl font-mono font-semibold text-white/85">
              {payment.currency}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="font-mono text-white/55">
              ≈ ${listing.priceUsd.toFixed(2)} USD
            </span>
            <span className="text-white/25">·</span>
            <span className="text-white/65">
              on <span className="text-white/85 font-semibold">{payment.chain}</span>
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-[var(--color-border-subtle)]">
            <span className="text-xs text-white/55">Network + escrow fee</span>
            <span className="text-xs font-mono text-white/75">Included</span>
          </div>
          <div className="mt-3 flex items-start gap-2 text-[11px] text-white/60 leading-relaxed">
            <Lock className="size-3.5 mt-0.5 shrink-0 text-[var(--color-neon-cyan)]" />
            <span>
              Funds held in <span className="text-white/85">72-hour escrow</span> — released to the booster after you sign off, or automatically if you don&apos;t respond.
            </span>
          </div>
        </section>

        {hasInsufficientGas && (
          <div className="rounded-xl border border-[var(--color-neon-amber)]/40 bg-[var(--color-neon-amber)]/10 p-3 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--color-neon-amber)]">
              <AlertTriangle className="size-3.5" />
              Not enough ETH for gas
            </div>
            <div className="mt-1.5 text-white/65">
              Your wallet has{" "}
              <span className="font-mono text-white/85">
                {ethBalanceFormatted} ETH
              </span>{" "}
              — you need a small amount of ETH on{" "}
              <span className="text-white/85">{primaryChain.name}</span> to pay
              network fees, separate from your USDC.
            </div>
            {GAS_TOPUP_URL && (
              <div className="mt-1.5 text-white/70">
                Get free testnet ETH from{" "}
                <a
                  href={GAS_TOPUP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[var(--color-neon-cyan)] hover:brightness-110"
                >
                  alchemy.com faucet
                </a>
                .
              </div>
            )}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-3 text-xs text-[var(--color-danger)]">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="px-4 sm:px-6 py-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-deep)]/60 shrink-0 space-y-2">
        {isAuthenticated && walletShort && (
          <div className="flex items-center gap-1.5 text-[11px] text-white/55">
            <Wallet className="size-3" />
            Paying from <span className="font-mono text-white/80">{walletShort}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onConfirm}
          disabled={submitting || (isAuthenticated && hasInsufficientGas)}
          className={cn(
            "w-full inline-flex items-center justify-center gap-2.5 h-14 rounded-2xl",
            "text-base font-bold text-[var(--color-text-inverse)] cursor-pointer",
            "bg-[var(--color-neon-cyan)] hover:brightness-110 active:scale-[0.985]",
            "shadow-[0_4px_24px_oklch(78%_0.18_200_/_28%)] hover:shadow-[0_6px_28px_oklch(78%_0.18_200_/_42%)]",
            "transition-[filter,transform,box-shadow] duration-150",
            "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 disabled:shadow-none",
          )}
        >
          {status === "switching" ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              Switching to {primaryChain.name}…
            </>
          ) : status === "approving" ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              Approving {payment.currency}…
            </>
          ) : status === "locking" ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              Locking in escrow…
            </>
          ) : !isAuthenticated ? (
            <>
              <Wallet className="size-5" /> Sign in to pay
            </>
          ) : hasInsufficientGas ? (
            <>
              <AlertTriangle className="size-5" /> Add ETH to continue
            </>
          ) : (
            <>
              <Lock className="size-5" />
              Pay {listing.priceUsd.toFixed(2)} {payment.currency}
            </>
          )}
        </button>
      </footer>
    </>
  );
}

// ── Success state ──────────────────────────────────────────────

function SuccessState({
  orderId,
  vaultOrderId,
  vaultTxHash,
  onView,
  onClose,
}: {
  orderId: string;
  vaultOrderId: bigint | null;
  vaultTxHash: Hex | null;
  onView: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="grid place-items-center size-16 rounded-full bg-[var(--color-success)]/15 text-[var(--color-success)] ring-1 ring-[var(--color-success)]/30 mb-4">
        <CheckCircle2 className="size-8" />
      </div>
      <h3 className="font-display text-xl font-bold text-white">
        Order placed
      </h3>
      <p className="mt-1.5 text-sm text-white/65 max-w-[280px] leading-relaxed">
        Your boost is locked in escrow. The booster will accept shortly — track progress in My Orders.
      </p>
      <div className="mt-3 px-3 py-1.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)] text-[11px] font-mono text-white/70">
        {orderId}
      </div>
      {vaultOrderId !== null && (
        <div className="mt-2 text-[10px] text-white/55">
          on-chain order{" "}
          <span className="font-mono text-white/80">
            #{vaultOrderId.toString()}
          </span>
        </div>
      )}
      {vaultTxHash && (
        <a
          href={getTxExplorerUrl(primaryChain.id, vaultTxHash)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-[var(--color-neon-cyan)] hover:underline"
        >
          tx {vaultTxHash.slice(0, 10)}…{vaultTxHash.slice(-6)}
          <ExternalLink className="size-2.5" />
        </a>
      )}
      <div className="mt-6 grid grid-cols-2 gap-2 w-full max-w-[280px]">
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-full text-xs font-medium border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)] text-white/85 hover:border-[var(--color-border-strong)] cursor-pointer transition-colors"
        >
          Keep browsing
        </button>
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center justify-center gap-1.5 h-10 rounded-full text-xs font-semibold text-[var(--color-text-inverse)] bg-[var(--color-neon-cyan)] hover:brightness-110 cursor-pointer transition-[filter]"
        >
          View orders <ArrowRight className="size-3.5" />
        </button>
      </div>
      <Link
        href="/account/orders"
        className="mt-3 inline-flex items-center gap-1 text-[11px] text-white/55 hover:text-white/85"
      >
        Or open My Orders <ExternalLink className="size-3" />
      </Link>
    </div>
  );
}

// ── Atoms ──────────────────────────────────────────────────────

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 px-3 py-2">
      <div className="text-[10px] font-mono text-white/45 uppercase tracking-[0.2em]">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-semibold text-white flex items-center gap-1">
        {Icon && <Icon className="size-3 text-white/55" />}
        {value}
      </div>
    </div>
  );
}

function ModeChip({
  icon: Icon,
  label,
  on,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  on: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-medium border",
        on
          ? "border-[var(--color-neon-cyan)]/40 bg-[var(--color-neon-cyan)]/10 text-white"
          : "border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-elevated)]/40 text-white/40",
      )}
    >
      <Icon className={cn("size-3", on ? "" : "opacity-60")} />
      {!on && <ZapOff className="hidden" />}
      {label}
    </span>
  );
}

const ACCENT_COLOR = {
  cyan: "var(--color-neon-cyan)",
  magenta: "var(--color-neon-magenta)",
  violet: "var(--color-neon-violet)",
  amber: "var(--color-neon-amber)",
} as const;

interface PaymentOption extends CheckoutPayment {
  /** web3icons token symbol used for the brand mark. */
  tokenSymbol: string;
  /** web3icons network id (lowercase, hyphenated). */
  networkName: string;
  accent: string;
  /** Greyed-out + non-selectable when its vault isn't deployed yet. */
  disabled?: boolean;
  /** Label rendered as a chip on disabled options (e.g. "Coming soon"). */
  comingSoonLabel?: string;
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    currency: "USDC",
    chain: "Base",
    tokenSymbol: "USDC",
    networkName: "base",
    accent: "var(--color-neon-cyan)",
  },
  {
    currency: "USDT",
    chain: "BSC",
    tokenSymbol: "USDT",
    networkName: "bsc",
    accent: "var(--color-neon-amber)",
    // BSC vault isn't deployed yet — keep the option visible so users know
    // it's coming, but block selection so checkout can't try to use it.
    disabled: true,
    comingSoonLabel: "Soon",
  },
];

function fmtEta(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const d = Math.round(hours / 24);
  return `${d}d`;
}

function shortAddr(addr: string | null | undefined): string | null {
  if (!addr || addr.length < 12) return null;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
