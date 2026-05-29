"use client";

import { useQuery } from "@tanstack/react-query";
import { ChainType, getChains, type ExtendedChain } from "@lifi/sdk";
import { ensureLifiConfig } from "@/lib/trade/lifi";

/**
 * All EVM chains LI.FI can route through. Chains change rarely, so this is
 * cached for an hour. The custom Exchange filters this down to the chains
 * the connected wallet (wagmi config) can actually transact on before
 * rendering the chain picker.
 */
export function useLifiChains() {
  return useQuery({
    queryKey: ["lifi", "chains"],
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<ExtendedChain[]> => {
      ensureLifiConfig();
      return getChains({ chainTypes: [ChainType.EVM] });
    },
  });
}
