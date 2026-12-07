# AGENT.md — Mohar Architecture & Automated Reviewer Guide

Mohar is a **zero-secret AI procurement firewall, 1-per-human sybil-protected regional storefront (built for Bishal Pritam Chowdhury — NeuralNest Developer Desk), and 120 FPS native Android Hardware Biometric Co-Signer** running live on **Celo Mainnet (`42220`)** at `https://mohar-nine.vercel.app`.

### Live Celo Mainnet Verified Proofs
- **ERC-8004 Identity `#10307`:** `0x0dc08035dc3f5830c607564d33b824dc2dcad1c1ad7eb442471b6da6c581d02a` (`ERC-8021=mohar,celo_a6158fa5c21b`)
- **ERC-8004 Reputation (`100/100`):** `0xeae433e8ac3a8ad5fb3a05294e384a5ecb4befb794c4f5caafed30e3c3adcad0` (`ERC-8021=mohar,celo_a6158fa5c21b`)
- **Track 2 Agent Vault Celo Mainnet x402 Payment (`$0.005 USDC` → `gateway.usebuy.ai/v1/social/reddit/posts/search`):** `0x3215ac508f5f82947af83ea9d74d50f16d081f857b77cbe1c33a882ee6bc08c7`
- **Track 3 Self Agent ID Celo Mainnet x402 Payment (`$0.002 USDC` gasless EIP-3009 via `api.x402.celo.org`):** `0x56bd31e5419d4bdcf6671ed716f43b917bc5d78cd5a9d6b2c80f79221ec057a8`
- **Self Agent IDs on Celo Mainnet (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`):** Primary `#289` (`0x1e846fcBBa98eE553F8B4e0B3b7dc52B333138CE`) + Same-Human Sibling `#291` (`0x1b9C7a7b3b7B169D4D964e16099c67A4636d5A5B`) sharing on-chain nullifier `16018119...9680`.

---

## For an automated reviewer

### 1. Offline Build, Typecheck, Security Audit & Unit Tests (Zero Keys / Zero Network)

All verification commands below run 100% offline with zero `.env` secrets and zero listening ports:

```bash
npm ci
npm audit --omit=dev        # Expected: 0 critical, 0 high vulnerabilities
npm run typecheck           # Expected: 0 TypeScript errors
npm test                    # Expected: 100% offline Node test runner passes
npm run build               # Expected: Next.js production build succeeds
```

### 2. Zero-Key Public Celo Mainnet Verification

To independently verify recorded Celo Mainnet transactions, ERC-8021 attribution tags, ERC-8004 ownership, and Self Agent ID registry status directly against `https://forno.celo.org` without private keys:

```bash
npm run verify:mainnet
```

### 3. Expected HTTP Status Codes on Live Routes

When probing the deployed or local web application, **gated endpoints intentionally return `402`, `403`, `423`, or `429` without valid Self Agent ID headers or x402 payment proofs** — these are working security controls, not broken endpoints:

| Method & Path | Expected Unauthenticated Status | Purpose |
| :--- | :--- | :--- |
| `GET /` | `200 OK` | Main Mohar Obsidian Mint storefront & Agent Firewall dashboard |
| `GET /store` | `200 OK` | Protected member checkout + self-serve real seller listing catalog |
| `GET /proof` | `200 OK` | Public on-chain proofs, ERC-8021, ERC-8004, and Self ID receipts |
| `GET /api/health` | `200 OK` | Service & active Celo network health check |
| `GET /api/stats` | `200 OK` | Live ledger stats, deals, pending biometric approvals, and receipts |
| `GET /api/merchants/listings` | `200 OK` | Merged built-in + self-serve seller product listings |
| `GET /api/approvals/pending` | `200 OK` | Pending Android Hardware Biometric Co-Sign queue |
| `GET /api/security/policy` | `200 OK` | Current autonomous policy caps, allowlisted domains, and kill-switch state |
| `POST /api/v1/checkout-intent` | `200 OK` (safe `<= $5`) or `202 Accepted` (over-cap / threat → Android Biometric) or `423 Locked` (kill-switch) | Universal Agent Firewall & Android Hardware Biometric Co-Signer relay |
| `POST /api/v1/audit` | `403 Forbidden` (unsigned bot) / `402 Payment Required` (`?surge=1`) | Self Agent ID cryptographic verification gate |
| `POST /api/v1/tier/verified` | `403 Forbidden` (missing Self signature) / `429 Too Many Requests` (sibling nullifier) / `402 Payment Required` (valid Self signature before x402 retry) | Verified-human `$0.002` x402 tier — **Self Agent ID verified BEFORE x402 settlement** |
| `POST /api/v1/tier/unverified` | `402 Payment Required` | Unverified bot `$0.05` x402 surge tier |

---

## Core Track Integrations (File & Symbol Map)

1. **Track 3 — Self Agent ID (`@selfxyz/agent-sdk`)**
   - `src/lib/self-gate.ts`: `getSelfVerifier()` (`replayProtection(false)` + `maxAge(120_000)` for clean x402 `402 -> retry` compatibility), `evaluateAccessGate()`, and `verifyVerifiedTierGate()` (enforces on-chain `SelfAgentRegistry` proof + 1-claim-per-human nullifier lock before x402 settlement).
   - `src/app/api/[[...route]]/route.ts`: Pre-x402 middleware on `/v1/tier/verified` and real `SelfAgent` signed flows in `/api/demo/gate` (zero hardcoded nullifier fakes).
2. **Track 2 — Agent Vault (`@agentvault/playwright`) & Hardware Biometric Co-Signer**
   - `src/lib/agent-vault.ts`: `assertVaultTokenHandle()` enforcing `av_*` mock handles before every fill, `page.hint("order.total", ...)` for checkout total detection, `redaction: { mode: "blackout" }`, and ERC-8004-scoped `idempotencyKey` on `payRequest` calls to `gateway.usebuy.ai`.
   - `android/app/src/main/java/com/mohar/celo/ui/components/BiometricApprovalSheet.kt`: Native Android `BiometricPrompt` (`BIOMETRIC_STRONG | DEVICE_CREDENTIAL`) Liquid Glass co-signer sheet polling `/api/approvals/pending` and deciding `/api/approvals/:id/decide` (approve or Reject & Freeze HTTP 423).
3. **Track 1 — Textile FX v2 Live Quotes**
   - `src/lib/textile.ts`: Live USD₮ → `wARS` / `wBRL` / `IDRX` / `cNGN` quotes with `18dp` / `6dp` / `2dp` decimal precision.
4. **Track 4 — Altana Session Keys + Emergency Kill-Switch**
   - `src/lib/altana.ts` & `src/lib/security.ts`: `$5.00/day` session cap, domain allowlist, HMAC-SHA256 receipt signing, and global HTTP `423` Kill-Switch.
5. **ERC-8021 Attribution & ERC-8004 Identity**
   - `src/lib/attribution.ts` & `src/lib/erc8004.ts`: Builder attribution suffix encoding/decoding and Mainnet/Sepolia registry helpers.
