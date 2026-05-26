// Shared block-explorer URL builder. CheckoutDrawer, the wallet page, and
// any future on-chain UI import from here rather than rolling their own
// copy — keeps the per-chain mapping in one place when we add more
// vaults (BSC, Arbitrum, …).

import type { Hex } from "viem";
import { baseSepolia } from "viem/chains";

/**
 * Explorer URL for a transaction on the supplied chain. The G3MX app only
 * deploys to Base today, so mainnet Basescan is the default for every
 * non-Sepolia chain id.
 */
export function getTxExplorerUrl(chainId: number | undefined, hash: Hex): string {
  if (chainId === baseSepolia.id) {
    return `https://sepolia.basescan.org/tx/${hash}`;
  }
  return `https://basescan.org/tx/${hash}`;
}
