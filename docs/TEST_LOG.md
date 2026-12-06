# Mohar Engineering & Multi-Round Test Log

All verification rounds executed during development on Windows (`Celo Sepolia Testnet`, `chainId 11142220`, plus live `api.textilecredit.com/v2` mainnet quotes and `wss://proxy.agentvault.io/v1` proxy). Sensitive API keys and private keys are omitted from this log.

---

## Round 1 — Static Types, Gate Logic & Offline Suite

- **Commands:** `npm run typecheck`, `npm test` (`npx tsx --test test/mohar.test.ts`)
- **Result:** Passed (`7/7` tests green, `0` type errors).
- **Verified Cases:**
  1. Attribution suffix encoding/decoding returns `["altana", "mohar", "celo_a6158fa5c21b"]` (`@celo/attribution-tags`).
  2. Self gate returns `403` for unverified bots, enforces `3/day` shared human nullifier quota and `429 per_human_limit` across sibling agents, and enforces per-deal nullifier rebate claim cap.
  3. `/api/health`, `/api/stats`, `/api/openapi.json`, `/api/simulate`, `/skill.md`, `/llms.txt`, and `/.well-known/agent-card.json` respond with valid structures.
- **Bug Fixed During Build:**
  - `next/font/google` hit a Next.js 15 webpack loader crash (`TypeError: Cannot read properties of null (reading '1')`). Replaced with explicit Google Fonts `<link>` in `src/app/layout.tsx` and CSS font variables in `src/app/globals.css`.

---

## Round 2 — Live Agent Vault Enclave & Proxy Redaction

- **Command:** `npm run demo:vault` (`scripts/run-vault-demo.ts`)
- **Result:** Exit `0` against `wss://proxy.agentvault.io/v1`.
- **Verified Observations:**
  - Located pre-authorized mock credentials (`loginTokenLabel: "ycombinator"`, `mockTokensCount: 2`, wallet handle `av_wallet_rm…m29b`).
  - Filled `https://news.ycombinator.com/login` with mock tokens (`filledFieldKinds: ["login_username", "login_password"]`, `deniedCount: 0`).
  - Verified post-fill visual redaction `redactionMode: "blackout"` and DOM read block `snapshotBlockedReason: "sensitive_data_blocked"`.
  - Recorded `Agent Vault` proof and receipt inside `data/proofs.json`.

---

## Round 3 — Live Altana Smart Wallet, Policy Limits & Emergency Revoke

- **Command:** `npm run demo:altana` (`scripts/run-altana-demo.ts`)
- **Result:** Exit `0` on Celo Sepolia (`11142220`).
- **Verified Transactions & Policy Guardrails:**
  - **Smart Wallet:** `0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1` (`https://testnet.altana.network/account/0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1`)
  - **Grant Scoped Session (`$5.00/day`, `USDC.transfer(address,uint256)`):** `0x572adfc0cc48501d7a410e1640bd59b6ed2957555593cee495a3ff6b066570a6`
  - **In-Policy Tagged Execution (`0.05 USDC`):** `0x0b4ee0391774b23926985d2ace88a5823044b2dd2da9be53ca81645257912823`
    - On-chain ERC-8021 calldata verification decoded `["altana", "mohar", "celo_a6158fa5c21b"]`.
  - **Negative Policy Check:** Attempting over-limit transfer failed cleanly with `spend_limit_exceeded`.
  - **Disposable Session + 1-Tx Revoke:**
    - Disposable grant: `0x161e52d80610f8d00ff2c308d2fc27ec1f7c19c4dfbf05c1d3e582e62fef0c9f`
    - Revoke tx: `0x0e3a2f6da39649a00271e667821bb2038f2793c7aa29384f7d7520bc486147e4`
    - On-chain `accountHasKey` after revoke: `false`.

---

## Round 4 — Live Textile FX v2, Celo Sepolia x402 Settlement & Claim Verifier

- **Commands:** `npm run test:sepolia`, `npm run verify:claims`
- **Bugs Caught & Fixed:**
  1. **Textile FX v2 API Envelope (`src/lib/textile.ts`):** Live `/v2/rfq/levels` and `/v2/rfq/preview` wrap results inside `{ data: { pairs, buyAmount } }`. Updated parser and verified live quotes (`5.00 USD₮ = 27.8743 wBRL`, `textile_v2_mainnet`).
  2. **x402 Self-Payment Rejection (`src/lib/x402-server.ts`, `scripts/init-wallets.ts`, `.env.local`):** `X402_SELLER_PAY_TO` previously defaulted to the same wallet as `AGENT_VERIFIED`, causing Celo's facilitator (`api.x402.sepolia.celo.org`) to refuse settlement (`payer === recipient`). Switched seller treasury to `0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1`.
  3. **`@x402/fetch` Retry Header Wipe (`src/lib/self-x402-client.ts`):** When `wrapFetchWithPayment` passed a cloned `Request` (containing `PAYMENT-SIGNATURE`) with `init === undefined`, `selfSigningFetch` only copied `init?.headers`, stripping `PAYMENT-SIGNATURE`. Updated `selfSigningFetch` to clone headers and body from `Request` instances before appending `x-self-agent-*` headers.
- **Final Result:** Exit `0` across all checks:
  - Discovery routes (`/api/health`, `/api/stats`, `/api/openapi.json`, `/skill.md`, `/llms.txt`, `/.well-known/agent-card.json`): all HTTP `200`.
  - `/api/simulate`: HTTP `200`, live `5.00 USD₮ = 27.8743 wBRL (textile_v2_mainnet)`.
  - `/api/v1/audit` (unverified bot): HTTP `403`.
  - Live x402 verified tier (`$0.002 USDC`): TX `0x2d43b6a1ea9fb2ed35e7e975b0db9cc68b139d0506bec90eb8b46c5820f4ff58`.
  - Live x402 bot surge tier (`$0.050 USDC`): TX `0xdbffcea42c33c78c684560adbd3842487fd5fe7a812106d791d280c022d7c401`.
  - `npm run verify:claims`: Checked `5` live Textile corridors, verified `4` on-chain TX hashes, confirmed Vault `redaction=blackout` and Altana wallet `0xD4f1F304...77d1`.

---

## Round 5 — Live Browser Visual, Interactive & Mobile (`390x844`) Audit

- **Tooling:** Headless browser inspection across `/`, `/store`, and `/proof` at `1440x900` and `390x844`.
- **Verified Flows:**
  - Desktop `/`: HTTP `200`, `0` console/page errors, all 3 merchant print illustrations loaded (`naturalWidth > 0`).
  - Clicked `1. Unverified Bot -> 403` (`403 REFUSED`), `2. Verified Human -> Free` (`VERIFIED HUMAN`), `3. Same-Human Sibling -> 429` (`429 SYBIL BLOCKED`), `4. Settle Real x402 ($0.002)` (live Sepolia TX `0x9342a1aef98dcc658a7a812a461d2e7693fc6b1a543021617e9bb2f4948f80fa`), `1-Click E2E Dry Run`, `Pre-Fill (Orient)` / `Post-Fill (Blackout)` toggle, and `wARS` live FX quote (`26150.8245 wARS` for `15.00 USDT`).
  - Inspected `/store` and `/proof`: all receipt explorer links (`↗`), tilted attribution stamp, and form controls verified.
- **UI Polish Fixes Applied After Round 5:**
  1. Added `min-w-0` to CSS Grid columns and `max-w-full overflow-x-auto` to the dry-run JSON `<pre>` in `src/components/MoharWorkbench.tsx` to eliminate `390x844` mobile overflow when the simulation drawer opens.
  2. Made `/store` header `flex-wrap` with `hidden sm:inline-block` on the long badge and tightened `<select>` option copy (`pr-8` + `corridorCurrency · price (+rebate) — merchant`) for clean mobile rendering.
  3. Adjusted `StampBadge.tsx` spring entrance (`opacity: 0.85`, `stiffness: 520`) so live stamps render crisply immediately upon state change.
