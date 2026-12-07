export interface MerchantDeal {
  id: string;
  slug: string;
  merchant: string;
  city: string;
  category: string;
  title: string;
  summary: string;
  image: string;
  listPriceUsd: string;
  verifiedPriceUsd: string;
  rebateUsdt: string;
  corridorCurrency: "wARS" | "wBRL" | "IDRX" | "cNGN";
  requiresHumanProof: boolean;
  maxClaimsPerHuman: number;
  vendorDomain: string;
}

export const MERCHANT_DEALS: MerchantDeal[] = [
  {
    id: "deal-dev-pack",
    slug: "dev-api-pack",
    merchant: "NeuralNest Developer Desk",
    city: "Kolkata, India",
    category: "Developer Infra",
    title: "NeuralNest Agent RPC + Webhook Telemetry Pack",
    summary:
      "Verified-human indie developer pack from NeuralNest Developer Desk (Bishal Pritam Chowdhury): 67% regional discount ($6 vs $18) + instant USD₮ → IDRX rebate, 1 claim per real human via Self Agent ID.",
    image: "/merchants/dark-infra.png",
    listPriceUsd: "18.00",
    verifiedPriceUsd: "6.00",
    rebateUsdt: "1.10",
    corridorCurrency: "IDRX",
    requiresHumanProof: true,
    maxClaimsPerHuman: 1,
    vendorDomain: "mohar.store",
  },
  {
    id: "deal-sao-paulo",
    slug: "sao-paulo-roast",
    merchant: "NeuralNest Developer Desk",
    city: "Kolkata / Global LatAm",
    category: "Mobile & UI Kit",
    title: "NeuralNest Compose 120 FPS AGSL Glass UI Kit",
    summary:
      "Production Jetpack Compose optical shader + BiometricPrompt co-signer template sold directly by NeuralNest with 1-per-human Self ZK anti-sybil gating and Ripio wBRL corridor rebates.",
    image: "/merchants/dark-coffee.png",
    listPriceUsd: "24.00",
    verifiedPriceUsd: "11.50",
    rebateUsdt: "1.25",
    corridorCurrency: "wBRL",
    requiresHumanProof: true,
    maxClaimsPerHuman: 1,
    vendorDomain: "mohar.store",
  },
  {
    id: "deal-palermo",
    slug: "palermo-studio",
    merchant: "NeuralNest Developer Desk",
    city: "Kolkata / Global LatAm",
    category: "Agent Security SDK",
    title: "NeuralNest Self ZK + x402 Anti-Sybil Gateway Kit",
    summary:
      "Drop-in Self Agent ID nullifier gate + Celo native x402 pricing tier boilerplate for indie API sellers, protected against multi-agent bot farms with instant wARS rebates.",
    image: "/merchants/dark-studio.png",
    listPriceUsd: "30.00",
    verifiedPriceUsd: "9.00",
    rebateUsdt: "1.05",
    corridorCurrency: "wARS",
    requiresHumanProof: true,
    maxClaimsPerHuman: 1,
    vendorDomain: "mohar.store",
  },
];
