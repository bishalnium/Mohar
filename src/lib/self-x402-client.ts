import type { SelfAgent } from "@selfxyz/agent-sdk";
import { decodePaymentResponseHeader, wrapFetchWithPayment, x402Client } from "@x402/fetch";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";
import { getActiveNetwork } from "../config/networks";
import { computeSelfSigningHash } from "./self-gate";

/**
 * Wraps fetch with BOTH SelfAgent EIP-191 request signing AND @x402/fetch
 * automatic 402 settlement. Re-signs Self headers on every attempt (initial
 * 402 probe + paid retry) so the replay-protection cache never rejects the retry.
 */
export function createSelfX402Fetch(privateKey: `0x${string}`): {
  address: `0x${string}`;
  fetchWithSelfAndX402: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  decodeSettlement: (res: Response) => ReturnType<typeof decodePaymentResponseHeader> | null;
} {
  const net = getActiveNetwork();
  const account = privateKeyToAccount(privateKey);
  let selfAgentPromise: Promise<SelfAgent | null> | null = null;
  const getSelfAgent = () => {
    if (!selfAgentPromise) {
      selfAgentPromise = import("@selfxyz/agent-sdk")
        .then(
          ({ SelfAgent: SelfAgentCtor }) =>
            new SelfAgentCtor({
              privateKey,
              network: net.selfNetwork,
              registryAddress: net.selfRegistry,
              rpcUrl: net.rpcUrl,
            })
        )
        .catch(() => null);
    }
    return selfAgentPromise;
  };

  const client = new x402Client();
  client.setSpendControls({ maxAmountPerPayment: "$1.00" });
  registerExactEvmScheme(client, {
    signer: account,
    schemeOptions: { [net.chainId]: { rpcUrl: net.rpcUrl } },
  });

  const selfSigningFetch: typeof globalThis.fetch = async (input, init) => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    const rawBody =
      typeof init?.body === "string"
        ? init.body
        : input instanceof Request && input.body
          ? await input.clone().text()
          : undefined;
    const selfAgent = await getSelfAgent();
    let selfHeaders: Record<string, string>;
    if (selfAgent) {
      selfHeaders = await selfAgent.signRequest(method, urlStr, rawBody);
    } else {
      const timestamp = Date.now().toString();
      const msgHash = computeSelfSigningHash(timestamp, method, urlStr, rawBody);
      const signature = await account.signMessage({ message: { raw: msgHash } });
      selfHeaders = {
        "x-self-agent-address": account.address,
        "x-self-agent-signature": signature,
        "x-self-agent-timestamp": timestamp,
      };
    }

    // Preserve headers from Request instances (e.g. PAYMENT-SIGNATURE set by @x402/fetch)
    const mergedHeaders = new Headers(input instanceof Request ? input.headers : undefined);
    if (init?.headers) {
      new Headers(init.headers).forEach((v, k) => mergedHeaders.set(k, v));
    }
    for (const [k, v] of Object.entries(selfHeaders)) {
      mergedHeaders.set(k, v);
    }

    if (input instanceof Request) {
      const signedRequest = new Request(input, { ...init, headers: mergedHeaders });
      return fetch(signedRequest);
    }

    return fetch(input, {
      ...init,
      headers: mergedHeaders,
    });
  };

  const wrapped = wrapFetchWithPayment(selfSigningFetch, client);

  return {
    address: account.address,
    fetchWithSelfAndX402: wrapped,
    decodeSettlement: (res: Response) => {
      const header = res.headers.get("payment-response") || res.headers.get("x-payment-response");
      if (!header) return null;
      try {
        return decodePaymentResponseHeader(header);
      } catch {
        return null;
      }
    },
  };
}
