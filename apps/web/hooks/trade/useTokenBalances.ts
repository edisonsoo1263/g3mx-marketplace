"use client";

import { useQuery } from "@tanstack/react-query";
import { getTokenBalances, type Token, type TokenAmount } from "@lifi/sdk";
import { ensureLifiConfig } from "@/lib/trade/lifi";

/**
 * On-chain balances for a set of tokens belonging to one wallet, via LI.FI's
 * multicall-backed balance service. Returns the same tokens enriched with an
 * `amount`. Disabled until we have both an address and a non-empty token set.
 * Short stale time so balances feel live after a trade settles.
 */
export function useTokenBalances(
  address: string | undefined,
  tokens: Token[],
) {
  return useQuery({
    queryKey: [
      "lifi",
      "balances",
      address,
      tokens.length > 0 ? tokens[0]?.chainId : undefined,
      tokens.length,
    ],
    enabled: Boolean(address) && tokens.length > 0,
    staleTime: 1000 * 20,
    queryFn: async (): Promise<TokenAmount[]> => {
      ensureLifiConfig();
      if (!address) return [];
      return getTokenBalances(address, tokens);
    },
  });
}
