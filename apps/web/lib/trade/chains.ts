import { arbitrum, base, baseSepolia, bsc } from "viem/chains";
import { useTestnet } from "@/lib/auth/wagmi";

/**
 * Chains the custom Exchange lets users trade on. Deliberately limited to the
 * networks the app's wagmi config can actually transact on — LI.FI routes
 * through 30+ chains, but execution needs the connected wallet to switch to
 * the chain, and our wallet connectors only know these. (See the switchChain
 * note in lib/trade/lifi.ts.)
 *
 * `networkIcon` is the @web3icons network id used elsewhere in the app
 * (CheckoutDrawer, settings) so chain marks stay visually consistent.
 */
export interface TradeChain {
  id: number;
  name: string;
  short: string;
  accent: string;
  networkIcon: string;
}

const CHAIN_META: Record<number, TradeChain> = {
  [base.id]: {
    id: base.id,
    name: "Base",
    short: "Base",
    accent: "#0052ff",
    networkIcon: "base",
  },
  [arbitrum.id]: {
    id: arbitrum.id,
    name: "Arbitrum",
    short: "ARB",
    accent: "#28a0f0",
    networkIcon: "arbitrum-one",
  },
  [bsc.id]: {
    id: bsc.id,
    name: "BNB Chain",
    short: "BNB",
    accent: "#f3ba2f",
    networkIcon: "bsc",
  },
  [baseSepolia.id]: {
    id: baseSepolia.id,
    name: "Base Sepolia",
    short: "Base Sep",
    accent: "#0052ff",
    networkIcon: "base",
  },
};

/**
 * The selectable trade chains for the active environment. Mainnet ships the
 * three production networks; testnet ships only Base Sepolia (LI.FI routing
 * is mainnet-first, so testnet is for UI verification, not live quotes).
 */
export const TRADE_CHAINS: TradeChain[] = useTestnet
  ? [CHAIN_META[baseSepolia.id]]
  : [CHAIN_META[base.id], CHAIN_META[arbitrum.id], CHAIN_META[bsc.id]];

export function getTradeChain(id: number | undefined): TradeChain | undefined {
  if (id === undefined) return undefined;
  return CHAIN_META[id];
}

/** Default chain both sides start on — the app's primary chain. */
export const DEFAULT_TRADE_CHAIN_ID: number = TRADE_CHAINS[0]?.id ?? base.id;
