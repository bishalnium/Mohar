import {
  ERC_8021_MARKER,
  fromDataSuffix,
  toDataSuffix,
  verifyTx,
  withAttribution,
  type DecodedSuffix,
  type TxClient,
} from "@celo/attribution-tags";
import { concat, createPublicClient, http, type Hex } from "viem";
import { loadLocalEnv } from "../config/env";
import { getActiveNetwork, NETWORKS, type CeloNetworkKey } from "../config/networks";

export function getAttributionTag(): string {
  loadLocalEnv();
  return process.env.ERC8021_ATTRIBUTION_TAG || "celo_a6158fa5c21b";
}

export function getAttributionCodes(): string[] {
  const tag = getAttributionTag();
  return tag === "mohar" ? ["mohar"] : ["mohar", tag];
}

/**
 * Builds the exact ERC-8021 calldata suffix for Mohar + Loops House tag.
 */
export function buildAttributionSuffix(codes: readonly string[] = getAttributionCodes()): Hex {
  return toDataSuffix(codes);
}

/**
 * Appends ERC-8021 attribution bytes to raw transaction calldata without
 * double-appending if the 16-byte marker is already present.
 */
export function appendAttribution(data: Hex, codes: readonly string[] = getAttributionCodes()): Hex {
  const cleanMarker = ERC_8021_MARKER.slice(2).toLowerCase();
  if (data.toLowerCase().endsWith(cleanMarker)) {
    return data;
  }
  return concat([data, buildAttributionSuffix(codes)]);
}

/**
 * Decodes ERC-8021 suffix directly from raw calldata (pure, offline).
 */
export function decodeCalldataAttribution(data: Hex): DecodedSuffix | null {
  return fromDataSuffix(data);
}

/**
 * Reads an on-chain transaction receipt/calldata and verifies ERC-8021 tags
 * (handles EOA calls, ERC-4337 UserOps, and Altana Orchestrator intents).
 */
export async function verifyTransactionTag(
  hash: Hex,
  netKey: CeloNetworkKey = getActiveNetwork().key
): Promise<DecodedSuffix | null> {
  const net = NETWORKS[netKey];
  const client = createPublicClient({
    chain: net.viemChain,
    transport: http(net.rpcUrl),
  });
  return verifyTx({ client: client as unknown as TxClient, hash });
}

export { ERC_8021_MARKER, withAttribution };
