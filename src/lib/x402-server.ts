import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { paymentMiddleware } from "@x402/hono";
import type { MiddlewareHandler } from "hono";
import { getAddress } from "viem";
import { loadLocalEnv } from "../config/env";
import { getActiveNetwork } from "../config/networks";

let cachedServerKey = "";
let cachedMiddleware: MiddlewareHandler | null = null;

export function getSellerPayTo(): `0x${string}` {
  loadLocalEnv();
  const raw =
    process.env.X402_SELLER_PAY_TO || "0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1";
  return getAddress(raw);
}

/**
 * Builds Hono paymentMiddleware backed by Celo's native x402 facilitator
 * (https://api.x402.sepolia.celo.org on Sepolia, https://api.x402.celo.org on Mainnet).
 */
export function getX402PaymentMiddleware(): MiddlewareHandler {
  loadLocalEnv();
  const net = getActiveNetwork();
  const apiKey = process.env.X402_API_KEY || "";
  const payTo = getSellerPayTo();
  const cacheKey = `${net.key}:${payTo}:${Boolean(apiKey)}`;

  if (cachedMiddleware && cachedServerKey === cacheKey) {
    return cachedMiddleware;
  }

  const facilitator = new HTTPFacilitatorClient({
    url: net.x402FacilitatorUrl,
    createAuthHeaders: async () => {
      const headers: Record<string, string> = apiKey ? { "X-API-Key": apiKey } : {};
      return { verify: headers, settle: headers, supported: headers };
    },
  });

  const server = new x402ResourceServer(facilitator).register("eip155:*", new ExactEvmScheme());

  const verifiedAccepts = [
    {
      scheme: "exact" as const,
      network: net.caip2,
      payTo,
      price: {
        amount: "2000", // $0.002 USDC (6 decimals)
        asset: getAddress(net.usdc.address),
        extra: { name: net.usdc.eip712Name, version: net.usdc.eip712Version },
      },
    },
  ];

  if (net.usdt) {
    verifiedAccepts.push({
      scheme: "exact" as const,
      network: net.caip2,
      payTo,
      price: {
        amount: "2000", // $0.002 USDT (6 decimals)
        asset: getAddress(net.usdt.address),
        extra: { name: net.usdt.eip712Name, version: net.usdt.eip712Version },
      },
    });
  }

  const unverifiedAccepts = [
    {
      scheme: "exact" as const,
      network: net.caip2,
      payTo,
      price: {
        amount: "50000", // $0.05 USDC (25x anti-sybil surge pricing)
        asset: getAddress(net.usdc.address),
        extra: { name: net.usdc.eip712Name, version: net.usdc.eip712Version },
      },
    },
  ];

  const routes = {
    "POST /api/v1/tier/verified": {
      accepts: verifiedAccepts,
      description: "Mohar Verified Human-Backed Agent Deal Audit ($0.002)",
    },
    "POST /api/v1/tier/unverified": {
      accepts: unverifiedAccepts,
      description: "Mohar Unverified Bot Anti-Sybil Tier ($0.050)",
    },
  };

  cachedMiddleware = paymentMiddleware(routes, server);
  cachedServerKey = cacheKey;
  return cachedMiddleware;
}
