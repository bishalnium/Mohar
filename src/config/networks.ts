import type { Network } from "@x402/core/types";
import { defineChain, type Address } from "viem";
import { loadLocalEnv } from "./env";

export type CeloNetworkKey = "sepolia" | "mainnet";

export interface StablecoinConfig {
  symbol: "USDC" | "USDT" | "USAT";
  address: Address;
  decimals: number;
  eip712Name: string;
  eip712Version: string;
}

export interface CorridorTokenConfig {
  symbol: "wARS" | "wBRL" | "wCOP" | "cNGN" | "IDRX";
  name: string;
  country: string;
  address: Address;
  decimals: number;
  legacyFeePct: number;
}

export interface NetworkConfig {
  key: CeloNetworkKey;
  label: string;
  chainId: number;
  caip2: Network;
  rpcUrl: string;
  explorerUrl: string;
  x402FacilitatorUrl: string;
  selfNetwork: "testnet" | "mainnet";
  selfRegistry: Address;
  selfAgentVisa: Address | null;
  erc8004IdentityRegistry: Address;
  erc8004ReputationRegistry: Address;
  altanaKeyStore: Address;
  usdtFeeAdapter: Address | null;
  usdc: StablecoinConfig;
  usdt: StablecoinConfig | null;
  usat: StablecoinConfig | null;
  viemChain: ReturnType<typeof defineChain>;
}

export const celoSepoliaChain = defineChain({
  id: 11142220,
  name: "Celo Sepolia",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://forno.celo-sepolia.celo-testnet.org"] },
  },
  blockExplorers: {
    default: { name: "Celo Sepolia Blockscout", url: "https://celo-sepolia.blockscout.com" },
  },
  testnet: true,
});

export const celoMainnetChain = defineChain({
  id: 42220,
  name: "Celo",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://forno.celo.org"] },
  },
  blockExplorers: {
    default: { name: "Celoscan", url: "https://celoscan.io" },
  },
});

export const NETWORKS: Record<CeloNetworkKey, NetworkConfig> = {
  sepolia: {
    key: "sepolia",
    label: "Celo Sepolia Testnet",
    chainId: 11142220,
    caip2: "eip155:11142220",
    rpcUrl: "https://forno.celo-sepolia.celo-testnet.org",
    explorerUrl: "https://celo-sepolia.blockscout.com",
    x402FacilitatorUrl: "https://api.x402.sepolia.celo.org",
    selfNetwork: "testnet",
    selfRegistry: "0x043DaCac8b0771DD5b444bCC88f2f8BBDBEdd379",
    selfAgentVisa: null,
    erc8004IdentityRegistry: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
    erc8004ReputationRegistry: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63",
    altanaKeyStore: "0x83b30935f36d6ccf9B1ec3b5E47F2866b97cd27c",
    usdtFeeAdapter: null,
    usdc: {
      symbol: "USDC",
      address: "0x01C5C0122039549AD1493B8220cABEdD739BC44E",
      decimals: 6,
      eip712Name: "USDC",
      eip712Version: "2",
    },
    usdt: null,
    usat: null,
    viemChain: celoSepoliaChain,
  },
  mainnet: {
    key: "mainnet",
    label: "Celo Mainnet",
    chainId: 42220,
    caip2: "eip155:42220",
    rpcUrl: "https://forno.celo.org",
    explorerUrl: "https://celoscan.io",
    x402FacilitatorUrl: "https://api.x402.celo.org",
    selfNetwork: "mainnet",
    selfRegistry: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
    selfAgentVisa: "0xCa97f7586CF9De62B8ca516d7Ee25f6AEae5e109",
    erc8004IdentityRegistry: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
    erc8004ReputationRegistry: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63",
    altanaKeyStore: "0x83b30935f36d6ccf9B1ec3b5E47F2866b97cd27c",
    usdtFeeAdapter: "0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72",
    usdc: {
      symbol: "USDC",
      address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
      decimals: 6,
      eip712Name: "USDC",
      eip712Version: "2",
    },
    usdt: {
      symbol: "USDT",
      address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
      decimals: 6,
      eip712Name: "Tether USD",
      eip712Version: "1",
    },
    usat: {
      symbol: "USAT",
      address: "0xD2ab3C9A02DBBAB236BfEC45D1d755DF4267F771",
      decimals: 6,
      eip712Name: "Tether America USD",
      eip712Version: "1",
    },
    viemChain: celoMainnetChain,
  },
};

export const TEXTILE_FX_CONSTANTS = {
  apiBase: "https://api.textilecredit.com/v2",
  limitOrderReactor: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3" as Address,
  sellTokenUsdtMainnet: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e" as Address,
  protocolFeeBps: 2,
  corridors: {
    wARS: {
      symbol: "wARS",
      name: "Ripio Argentine Peso",
      country: "Argentina",
      address: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D",
      decimals: 18,
      legacyFeePct: 6.2,
    },
    wBRL: {
      symbol: "wBRL",
      name: "Ripio Brazilian Real",
      country: "Brazil",
      address: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0",
      decimals: 18,
      legacyFeePct: 4.8,
    },
    IDRX: {
      symbol: "IDRX",
      name: "Indonesian Rupiah Stablecoin",
      country: "Indonesia",
      address: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22",
      decimals: 2,
      legacyFeePct: 4.5,
    },
    cNGN: {
      symbol: "cNGN",
      name: "Compliant Nigerian Naira",
      country: "Nigeria",
      address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f",
      decimals: 6,
      legacyFeePct: 5.5,
    },
    wCOP: {
      symbol: "wCOP",
      name: "Ripio Colombian Peso",
      country: "Colombia",
      address: "0x8a1D45e102e886510e891d2Ec656a708991e2D76",
      decimals: 18,
      legacyFeePct: 5.1,
    },
  } satisfies Record<CorridorTokenConfig["symbol"], CorridorTokenConfig>,
};

export function getActiveNetworkKey(): CeloNetworkKey {
  loadLocalEnv();
  return process.env.CELO_NETWORK === "sepolia" ? "sepolia" : "mainnet";
}

export function getActiveNetwork(): NetworkConfig {
  return NETWORKS[getActiveNetworkKey()];
}

export function getExplorerTxUrl(txHash: string, netKey: CeloNetworkKey = getActiveNetworkKey()): string {
  return `${NETWORKS[netKey].explorerUrl}/tx/${txHash}`;
}

export function getExplorerAddressUrl(
  address: string,
  netKey: CeloNetworkKey = getActiveNetworkKey()
): string {
  return `${NETWORKS[netKey].explorerUrl}/address/${address}`;
}
