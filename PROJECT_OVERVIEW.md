# Mohar (मुहर) — Project Overview

> **Deals stamped by a real person, settled on Celo.**
> A sybil-proof deal & procurement desk where human-backed AI agents unlock verified regional pricing and instant local-currency rebates on Celo—and sign into merchant storefronts, run due diligence, and check out through Agent Vault without ever seeing a password, card, or treasury key.

**Target Event:** Celo *"Agents Open for Business"* Hackathon (Loops House · Deadline: Mon, Dec 7, 2026 at 09:00 GMT / 14:30 IST)
**Track Strategy:** Enter all 4 tracks with one cohesive commerce loop, focusing **80% of engineering depth & visual proof** on the 2 lowest-competition tracks (**Agent Vault** and **Self Agent ID**), while naturally satisfying **Altana Smart Agentic Wallets** and **Stablecoin Corridors (Textile FX)**.

---

## 1. The Real-World Problem Mohar Solves

When SaaS vendors, digital merchants, and cross-border suppliers try to serve AI shopping and procurement agents, both sides hit a brick wall:

1. **The Merchant's Problem (Sybil Drain & Treasury Risk):**
   - If a merchant offers a free daily price/audit quota, regional emerging-market discounts, or instant buyer rebates to AI agents, a single bot operator can spin up 500 wallets and drain the promo budget in seconds.
   - If the merchant gives a payout bot direct access to its treasury wallet key, one prompt-injection bug or pricing error can empty the company treasury.
2. **The Buyer's Problem (Secret & Card Exposure):**
   - To let an AI agent sign into vendor portals, verify whether a seller is legitimate, and complete a checkout, users today copy raw passwords, credit card numbers, or private wallet keys straight into `.env` files or LLM prompts.

---

## 2. How Mohar Solves It (One Cohesive 4-Track Loop)

Mohar connects all four hackathon primitives into a single, load-bearing commerce flow—nothing is bolted on:

1. **Self Agent ID (`Verified Agent Payments` — Primary Focus):**
   - Every agent querying Mohar's deal, seller-audit, and rebate API signs HTTP requests using `@selfxyz/agent-sdk` verified against `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944` on Celo Mainnet) and Celo Agent Visa.
   - **Three hard on-chain gates:**
     - **Who gets served (`403`):** Unverified bots trying to claim human-only deals or rebates are rejected with `HTTP 403 not_verified` before seeing a quote.
     - **Shared per-human quota (`429`):** Verified humans receive **3 free vendor/price audits per day** keyed by their zero-knowledge `humanNullifier`—so a second agent registered to the *same* human shares the quota and hits `HTTP 429 per_human_limit`.
     - **Dynamic x402 repricing (`402`):** Past the free quota, verified agents pay **$0.002 USDC / USD₮** per call via Celo's native x402 facilitator (`api.x402.celo.org`), while unverified scraper bots on public endpoints face strict rate limits (`2 req/min`) and **25x anti-sybil pricing ($0.05 USDC)**.

2. **Agent Vault (`Online & Onchain Checkouts` — Primary Focus):**
   - The buyer's procurement agent operates strictly through **Agent Vault** (`@agentvault/playwright` + MCP) using inert mock tokens (`av_login_*`, `av_addr_*`, `av_card_*`, `av_wallet_*`)—never raw passwords, cards, or wallet keys.
   - **Cohesive Web2 Sign-In & Checkout:** The agent signs into both a third-party creator/vendor platform (e.g., `github.com` / `gumroad.com`) and Mohar's own HTTPS **Merchant Member Storefront** (`/store`), triggering Agent Vault's read-surface blackout (`sensitive_data_blocked`) so credentials never enter LLM context.
   - **Due Diligence Over x402 (`usebuy.ai`):** Before checking out, the agent pays from its **Agent Vault Celo Wallet (`av_wallet_*`)** to `gateway.usebuy.ai` for live seller reputation and store checks (X/Reddit search & isolated browser snapshot).
   - **Hard Spend Cap & Auto-Pause Demo:** Configured with tight per-tx and weekly limits (`autoPauseOnLimit: true`). Crossing the budget immediately returns `limit_reached` ($0 spent) and pauses the card until the human owner clicks **Resume**.

3. **Altana Smart Agentic Wallets (`Secondary Integration`):**
   - Mohar's merchant rebate & supplier-payout treasury runs from a non-custodial **Altana EIP-7702 Smart Wallet** on Celo Mainnet (`KeyStore` `0x83b30935f36d6ccf9B1ec3b5E47F2866b97cd27c`).
   - The merchant grants a scoped session key with a **$5/day USD₮ spend cap**, strict contract allowlist (`LimitOrderReactor`, `USD₮`, local stablecoins, `x402Tokens`), and 7-day expiry.
   - The UI and CLI prove in-policy tagged execution, negative policy rejections (`[call_not_permitted]` / `[spend_limit_exceeded]`), and a **1-tx Emergency Revoke** kill switch.

4. **Textile FX Corridors (`Secondary Integration`):**
   - When an order settles or a verified buyer/supplier claims a local-currency rebate/payout, the agent checks live `GET /v2/rfq/levels?chainId=42220`, requests a firm **Textile FX v2 RFQ** (`USD₮ -> wARS / wBRL / IDRX / cNGN`), executes the ERC-8021-tagged swap via `LimitOrderReactor` (`0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`), and settles local stablecoins directly to real external non-team recipient wallets with an on-chain rate comparison receipt.

---

## 3. Core Features & Pages

- **Wallet-Free Interactive Homepage (`/`):** Zero "Connect Wallet" barrier for judges or AskBots reviewers (`#10117`–`#10126`). Includes:
  - **Live Gate Tester:** Trigger an unverified bot (`403`), a verified human agent (`200` / `$0.002` x402), and a same-human sibling agent (`429 per_human_limit`) live.
  - **Agent Vault Isolation & Limit-Breach Inspector:** View sanitized mock-token sign-in logs, `usebuy.ai` due-diligence receipts, and the live `limit_reached` auto-pause event.
  - **Altana Guardrail & Kill-Switch Console:** Read live `KeyStore.isValidKey` state, negative policy test proofs, and 1-tx revoke status.
  - **Live Textile FX Corridor Calculator:** Real-time `USD₮ -> wARS / wBRL / IDRX / cNGN` quotes directly from Textile FX v2.
- **Merchant Member Storefront (`/store`):** Clean HTTPS member login & checkout flow designed for cohesive Agent Vault sign-in and purchase execution.
- **Public On-Chain Proof Ledger (`/proof`):** Live Celoscan transaction feed explicitly separating **Builder Self-Tests** from **Independent External Users**, decoding ERC-8021 calldata tags and linking to `8004scan.io` reputation ratings.
- **Full Agent & AskBots Discovery Suite:** Serves `/skill.md`, `/llms.txt`, `/.well-known/agent-card.json`, `/api/openapi.json`, `/api/health`, `/api/simulate`, plus an **MCP server** (`src/mcp/server.ts`) and MiniPay viewport support.

---

## 4. Anti-AI-Slop Visual Design & Animation System

Benchmarked against the craft of `bhav.exprmnts.fun` and `kovenra.xyz`, Mohar uses an original **Tactile Print & Merchant Ledger** aesthetic:

- **Palette:** Warm alabaster paper (`#FAF7F2`), crisp receipt white (`#FFFFFF` / `#FFFDF9`), warm espresso ink (`#141210` with `2px` solid borders and hard offset shadows `0 5px 0 #141210`), vermilion ink stamp (`#D94E2A`), deep bank-ledger green (`#155E44`), and warm ochre (`#F2B830`). Zero dark-mode purple/blue neon blobs or glassmorphism.
- **Typography:** `Bricolage Grotesque` (expressive display headlines) + `Plus Jakarta Sans` (clean body prose) + `JetBrains Mono` (tabular receipts, status codes, hashes).
- **Logo Mark:** Hand-authored **2-primitive geometric SVG** seal (`Mohar` stamp ring inside rounded badge)—readable from 16px favicon to header lockup.
- **Purposeful Motion (Framer Motion + CSS):** Physical rubber-stamp slam transitions when live gates return `403 REFUSED`, `429 LIMIT`, `VERIFIED`, or `CAP HIT`, pressable button shadow-collapse physics, and serrated `conic-gradient` paper receipt reveals—all honoring `prefers-reduced-motion`.

---

## 5. Three-Stage Testing & Testnet-to-Mainnet Parity

All chain addresses, token decimals (`wARS`/`wBRL` 18dp, `cNGN` 6dp, `IDRX` 2dp), EIP-712 domains (`"Tether USD"` v1, `"USDC"` v2), and facilitators route through one typed config (`src/config/networks.ts`):

1. **Stage 1 — Offline Deterministic Suite (`npm test`):** $0, zero keys needed. Tests Self signature/nullifier logic, dual-request x402 header re-signing, decimal math, ERC-8021 suffix encoding, and Agent Vault policy limits.
2. **Stage 2 — Celo Sepolia (`11142220`) Live Testnet:** Unlimited free test CELO & Circle test USDC (`CELO_NETWORK=sepolia`), Self mock passports, Altana Sepolia session keys, and live free Celo Mainnet Textile FX quote previews (`FXProvider` simulates swap execution locally).
3. **Stage 3 — Celo Mainnet (`42220`) Production:** Flip `CELO_NETWORK=mainnet` + `ALLOW_MAINNET_SPEND=1` with zero code changes to run real Aadhaar/Passport Self Agent IDs, Agent Vault `usebuy.ai` calls, Altana `KeyStore` policies, and ERC-8021-tagged Textile FX payouts.
