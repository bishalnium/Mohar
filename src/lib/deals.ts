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
    merchant: "Kochi Cloud & Telemetry Desk",
    city: "Kochi, India",
    category: "Developer Infra",
    title: "Agent RPC + Webhook Starter Pack",
    summary:
      "Member-only developer infra bundle with instant USD₮ → IDRX/cNGN/wBRL cashback for verified human-backed agents.",
    image: "/merchants/dark-infra.png",
    listPriceUsd: "18.00",
    verifiedPriceUsd: "6.00",
    rebateUsdt: "1.10",
    corridorCurrency: "IDRX",
    requiresHumanProof: true,
    maxClaimsPerHuman: 1,
    vendorDomain: "news.ycombinator.com",
  },
  {
    id: "deal-sao-paulo",
    slug: "sao-paulo-roast",
    merchant: "Torrefacao Vila Madalena",
    city: "Sao Paulo, Brazil",
    category: "Specialty Supply",
    title: "Single-Origin Wholesale Coffee Voucher",
    summary:
      "Direct wholesale crate voucher unlocked via Self Agent ID (1 per human) and settled in Ripio wBRL over Textile FX.",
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
    merchant: "Taller Palermo Print & Type",
    city: "Buenos Aires, Argentina",
    category: "Design Assets",
    title: "Editorial Type & Specimen License",
    summary:
      "Regional LatAm studio license protected against sybil scraping; settles instant wARS rebates via Altana-capped treasury.",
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
