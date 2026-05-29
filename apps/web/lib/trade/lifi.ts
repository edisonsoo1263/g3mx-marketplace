import { createConfig, EVM } from "@lifi/sdk";
import { getWalletClient, switchChain } from "@wagmi/core";
import { wagmiConfig } from "@/lib/auth/wagmi";

/**
 * LI.FI SDK initialization for the custom Exchange UI.
 *
 * We drive the SDK directly (no @lifi/widget) so the Exchange can be styled
 * to the G3MX terminal aesthetic. The SDK's EVM provider is bridged to the
 * app's wagmi config so it transacts with whatever wallet the user connected
 * through Privy — embedded, Base Account, MetaMask, etc.
 *
 * Why @wagmi/core's getWalletClient/switchChain instead of React hooks:
 * during a cross-chain route, executeRoute() switches the wallet's chain
 * mid-flight (e.g. swap on Base → bridge → claim on Arbitrum) and then asks
 * for a wallet client on the *new* chain. A hook's value can't update inside
 * that async callback, so we fetch a fresh per-chain client on demand — the
 * same pattern the official widget uses internally.
 */

let configured = false;

export function ensureLifiConfig(): void {
  if (configured) return;
  createConfig({
    integrator: "g3mx-marketplace",
    providers: [
      EVM({
        getWalletClient: () => getWalletClient(wagmiConfig),
        switchChain: async (chainId) => {
          // LI.FI types this callback's chainId as a plain number (it can
          // route through 30+ chains), but wagmi's action only accepts the
          // ids we configured. We constrain the Exchange's chain picker to
          // the wagmi-configured set, so in practice chainId is always one
          // of these; the cast just bridges the wider LI.FI type to wagmi's
          // narrower union. An unconfigured chain throws here (surfaced to
          // the user) rather than silently mis-routing.
          const chain = await switchChain(wagmiConfig, {
            chainId: chainId as (typeof wagmiConfig)["chains"][number]["id"],
          });
          return getWalletClient(wagmiConfig, { chainId: chain.id });
        },
      }),
    ],
  });
  configured = true;
}
