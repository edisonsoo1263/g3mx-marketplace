"use client";

import { useState, type ReactNode } from "react";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider } from "@privy-io/wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig, primaryChain, supportedChains } from "@/lib/auth/wagmi";
import { AuthProvider } from "@/hooks/useAuth";
import { SidebarProvider } from "@/hooks/useSidebar";
import { LocaleProvider } from "@/hooks/useLocale";

interface ProvidersProps {
  children: ReactNode;
}

/**
 * G3MX provider stack:
 *   Privy (wallet + email + Google / GitHub / X social-to-wallet)
 *     └─ Wagmi (chain reads/writes)
 *         └─ ReactQuery (data fetching)
 *             └─ AuthProvider (unified Privy session)
 */
export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false },
    },
  }));

  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

  // No Privy app ID → stub auth (logged-out everywhere) so the tree still mounts.
  if (!privyAppId) {
    return (
      <LocaleProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider withPrivy={false}>
            <SidebarProvider>{children}</SidebarProvider>
          </AuthProvider>
        </QueryClientProvider>
      </LocaleProvider>
    );
  }

  return (
    <LocaleProvider>
      <PrivyProvider
        appId={privyAppId}
        config={{
          appearance: {
            theme: "dark",
            accentColor: "#00f0ff",
            logo: "/brand/g3mx-logo.png",
            showWalletLoginFirst: false,
            // Surface the Base Account passkey smart wallet first in the
            // wallet picker so non-crypto-native gamers land on the gasless
            // path before MetaMask et al.
            walletList: [
              "base_account",
              "metamask",
              "coinbase_wallet",
              "wallet_connect",
              "rainbow",
              "phantom",
            ],
          },
          loginMethods: [
            "email",
            "wallet",
            "google",
            "github",
            "twitter",
            "discord",
          ],
          embeddedWallets: {
            createOnLogin: "users-without-wallets",
          },
          // Enable the Base Account (passkey-based smart wallet) connector.
          // Production-safe on Base mainnet — paired with a paymaster in
          // Phase 2 for gasless USDC checkout.
          externalWallets: {
            baseAccount: {},
          },
          // Primary chain is Base (or Base Sepolia when
          // NEXT_PUBLIC_USE_TESTNET=1). Embedded wallets default here.
          // Arbitrum and BSC stay supported for cross-chain balances.
          defaultChain: primaryChain,
          supportedChains: [...supportedChains],
        }}
      >
        <QueryClientProvider client={queryClient}>
          <WagmiProvider config={wagmiConfig}>
            <AuthProvider withPrivy={true}>
              <SidebarProvider>{children}</SidebarProvider>
            </AuthProvider>
          </WagmiProvider>
        </QueryClientProvider>
      </PrivyProvider>
    </LocaleProvider>
  );
}
