"use client";

import { useQuery } from "@tanstack/react-query";
import { getQuote, type LiFiStep } from "@lifi/sdk";
import { ensureLifiConfig } from "@/lib/trade/lifi";

export interface TradeQuoteParams {
  fromChain?: number;
  toChain?: number;
  /** Token contract address on the from-chain (0xeee… for native). */
  fromToken?: string;
  /** Token contract address on the to-chain. */
  toToken?: string;
  /** Amount in the from-token's smallest unit (wei-equivalent), as a string. */
  fromAmount?: string;
  /** Connected wallet address — quotes are address-specific (gas, allowance). */
  fromAddress?: string;
  /** Slippage as a fraction, e.g. 0.005 = 0.5%. */
  slippage?: number;
}

function isComplete(p: TradeQuoteParams): p is Required<
  Pick<
    TradeQuoteParams,
    "fromChain" | "toChain" | "fromToken" | "toToken" | "fromAmount" | "fromAddress"
  >
> &
  TradeQuoteParams {
  return (
    p.fromChain !== undefined &&
    p.toChain !== undefined &&
    Boolean(p.fromToken) &&
    Boolean(p.toToken) &&
    Boolean(p.fromAmount) &&
    p.fromAmount !== "0" &&
    Boolean(p.fromAddress)
  );
}

/**
 * Best single quote for the current trade inputs. Re-quotes every 30s (prices
 * move) and on input change. Disabled until every required input is present
 * and the amount is non-zero, so we never fire a doomed request. The returned
 * LiFiStep feeds straight into convertQuoteToRoute → executeRoute in Phase 2.
 */
export function useTradeQuote(params: TradeQuoteParams) {
  const enabled = isComplete(params);
  return useQuery({
    queryKey: ["lifi", "quote", params],
    enabled,
    refetchInterval: enabled ? 30_000 : false,
    retry: 1,
    queryFn: async (): Promise<LiFiStep> => {
      ensureLifiConfig();
      return getQuote({
        fromChain: params.fromChain!,
        toChain: params.toChain!,
        fromToken: params.fromToken!,
        toToken: params.toToken!,
        fromAmount: params.fromAmount!,
        fromAddress: params.fromAddress!,
        slippage: params.slippage,
      });
    },
  });
}
