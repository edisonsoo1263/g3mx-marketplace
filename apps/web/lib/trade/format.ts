import { formatUnits, parseUnits } from "viem";

/**
 * Token-amount + money formatting helpers for the custom Exchange. All amounts
 * crossing the LI.FI SDK boundary are strings in a token's smallest unit
 * (wei-equivalent); these convert to/from the human-facing display.
 */

/** Human input ("1.5") → smallest-unit string ("1500000000000000000"). */
export function toSmallestUnit(
  human: string,
  decimals: number,
): string | undefined {
  const trimmed = human.trim();
  if (!trimmed) return undefined;
  try {
    const raw = parseUnits(trimmed, decimals);
    return raw > 0n ? raw.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Smallest-unit string/bigint → trimmed human display ("1.5", "0.0001…"). */
export function fromSmallestUnit(
  raw: string | bigint | undefined,
  decimals: number,
  maxFractionDigits = 6,
): string {
  if (raw === undefined || raw === null) return "0";
  let value: number;
  try {
    value = Number(formatUnits(typeof raw === "bigint" ? raw : BigInt(raw), decimals));
  } catch {
    return "0";
  }
  if (!Number.isFinite(value)) return "0";
  if (value === 0) return "0";
  if (value > 0 && value < 0.0001) return "<0.0001";
  return value.toLocaleString("en-US", {
    maximumFractionDigits: maxFractionDigits,
  });
}

/** USD value formatter — accepts the SDK's stringified USD fields. */
export function formatUsd(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === "") return "$0.00";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "$0.00";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
}

/** Seconds → "~2m", "45s", "~1h 10m" for the route ETA. */
export function formatDuration(seconds: number | undefined): string {
  if (!seconds || seconds <= 0) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes ? `~${hours}h ${remMinutes}m` : `~${hours}h`;
}

/** Sum the USD cost of an SDK cost array (gasCosts / feeCosts). */
export function sumUsd(
  costs: ReadonlyArray<{ amountUSD?: string }> | undefined,
): number {
  if (!costs?.length) return 0;
  return costs.reduce((acc, c) => acc + (Number(c.amountUSD) || 0), 0);
}

/** Exchange rate: 1 fromToken = X toToken, formatted for display. */
export function deriveRate(
  fromAmountRaw: string,
  fromDecimals: number,
  toAmountRaw: string,
  toDecimals: number,
): string {
  try {
    const from = Number(formatUnits(BigInt(fromAmountRaw), fromDecimals));
    const to = Number(formatUnits(BigInt(toAmountRaw), toDecimals));
    if (!from || !Number.isFinite(from) || !Number.isFinite(to)) return "—";
    const rate = to / from;
    if (rate === 0) return "—";
    const digits = rate < 1 ? 6 : 4;
    return rate.toLocaleString("en-US", { maximumFractionDigits: digits });
  } catch {
    return "—";
  }
}
