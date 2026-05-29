"use client";

import { useQuery } from "@tanstack/react-query";
import { getTokens, type Token } from "@lifi/sdk";
import { ensureLifiConfig } from "@/lib/trade/lifi";

/**
 * Token list for a single chain, fetched from LI.FI's curated registry.
 * Scoped to one chain (not the full multi-chain dump) to keep the payload
 * small. Disabled until a chain is selected.
 */
export function useLifiTokens(chainId: number | undefined) {
  return useQuery({
    queryKey: ["lifi", "tokens", chainId],
    enabled: chainId !== undefined,
    staleTime: 1000 * 60 * 30,
    queryFn: async (): Promise<Token[]> => {
      ensureLifiConfig();
      if (chainId === undefined) return [];
      const res = await getTokens({ chains: [chainId] });
      return res.tokens[chainId] ?? [];
    },
  });
}
