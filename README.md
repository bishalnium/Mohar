# Mohar (मुहर) — Sybil-Proof Verified Agent Deal & Procurement Desk on Celo

**Mohar** (Hindi for *official seal*) is a real-world commerce and procurement workbench built for Celo's **Agents Open for Business** hackathon.

Merchants want to give AI shopping & procurement agents regional member pricing and instant local-currency rebates without getting drained by bot farms. Buyers want their agents to authenticate, pass human verification, and execute purchases without ever seeing a password, credit card, or treasury private key. Mohar solves both problems in one cohesive loop across all four hackathon tracks.

---

## Claim-by-Claim AST & On-Chain Evidence Matrix

Every track claim in this repository maps directly to verified source code and recorded runtime evidence:

| Track / Requirement | Claimed Behaviour | Code Location | Observed Proof / Test Evidence |
| :--- | :--- | :--- | :--- |
| **1. Self Agent ID + Celo x402** | Sybil-proof human-backed agent gate: `403` for unverified bots, `3/day` free member audits shared across a human's nullifier (`429 per_human_limit` for sibling agents), `$0.002 USDC/USDT` verified x402 tier vs `$0.050 USDC` 25x bot surge tier via Celo native x402 facilitator. | [`src/lib/self-gate.ts#L37-L241`](src/lib/self-gate.ts#L37-L241), [`src/lib/x402-server.ts#L12-L97`](src/lib/x402-server.ts#L12-L97), [`src/lib/self-x402-client.ts#L12-L65`](src/lib/self-x402-client.ts#L12-L65), [`src/app/api/[[...route]]/route.ts#L228-L470`](src/app/api/[[...route]]/route.ts#L228-L470) | Sepolia x402 `$0.002` TX: [`0x2d43b6a1...4ff58`](https://celo-sepolia.blockscout.com/tx/0x2d43b6a1ea9fb2ed35e7e975b0db9cc68b139d0506bec90eb8b46c5820f4ff58) & UI TX [`0x9342a1ae...80fa`](https://celo-sepolia.blockscout.com/tx/0x9342a1aef98dcc658a7a812a461d2e7693fc6b1a543021617e9bb2f4948f80fa); Bot `$0.050` surge TX: [`0xdbffcea4...c401`](https://celo-sepolia.blockscout.com/tx/0xdbffcea42c33c78c684560adbd3842487fd5fe7a812106d791d280c022d7c401) |
| **2. Agent Vault** | Zero-secret proxy login & checkout on `/store` and real web targets using `@agentvault/playwright` mock tokens (`av_*`), domain lock, `blackout` post-fill screenshots, blocked `sensitive_data_blocked` DOM snapshots, and cap-checked `payRequest`. | [`src/lib/agent-vault.ts#L56-L227`](src/lib/agent-vault.ts#L56-L227), [`src/app/store/page.tsx`](src/app/store/page.tsx), [`scripts/run-vault-demo.ts`](scripts/run-vault-demo.ts) | Live `wss://proxy.agentvault.io/v1` fill on `news.ycombinator.com/login` (`login_username`, `login_password`, `redactionMode: "blackout"`, `snapshotBlockedReason: "sensitive_data_blocked"`, wallet `av_wallet_rm…m29b`) |
| **3. Altana Smart Agentic Wallets** | Non-custodial smart wallet with `$5.00/day` scoped session key, target allowlist (`USDC.transfer(address,uint256)`), negative policy test (`spend_limit_exceeded`), and 1-tx emergency `revokeSession` verified on-chain. | [`src/lib/altana-wallet.ts#L38-L263`](src/lib/altana-wallet.ts#L38-L263), [`scripts/run-altana-demo.ts`](scripts/run-altana-demo.ts) | Wallet `0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1`; Grant TX [`0x572adfc0...6570a6`](https://celo-sepolia.blockscout.com/tx/0x572adfc0cc48501d7a410e1640bd59b6ed2957555593cee495a3ff6b066570a6); 0.05 USDC Exec TX [`0x0b4ee039...12823`](https://celo-sepolia.blockscout.com/tx/0x0b4ee0391774b23926985d2ace88a5823044b2dd2da9be53ca81645257912823); Revoke TX [`0x0e3a2f6d...147e4`](https://celo-sepolia.blockscout.com/tx/0x0e3a2f6da39649a00271e667821bb2038f2793c7aa29384f7d7520bc486147e4) (`accountHasKey: false`) |
| **4. Textile FX Corridors** | Live Celo Mainnet FX quotes & payout settlement paths from `USD₮` into Ripio `wBRL`, `wARS`, `wCOP`, `IDRX`, and `cNGN` via `api.textilecredit.com/v2` (`2 bps` fee vs 4.5%–6.2% legacy card/wire FX). | [`src/lib/textile.ts#L59-L203`](src/lib/textile.ts#L59-L203), [`src/config/networks.ts#L137-L184`](src/config/networks.ts#L137-L184), [`src/app/api/[[...route]]/route.ts#L208-L222`](src/app/api/[[...route]]/route.ts#L208-L222) | `npm run verify:claims` checks all 5 corridors live (`textile_v2_mainnet`); sample quote `5.00 USD₮ = 27.8743 wBRL` (`2 bps` fee) |
| **ERC-8021 Attribution** | Every agent transaction carries `celo_a6158fa5c21b` (`["altana", "mohar", "celo_a6158fa5c21b"]`) via `@celo/attribution-tags`. | [`src/lib/attribution.ts#L14-L54`](src/lib/attribution.ts#L14-L54) | Verified live on-chain via `fromDataSuffix`: Altana TX `0x0b4ee...12823` decodes `["altana", "mohar", "celo_a6158fa5c21b"]` |
| **AskBots + MCP + OpenAPI 3.1** | Zero-key dry run (`POST /api/simulate`), machine discovery (`/skill.md`, `/llms.txt`, `/.well-known/agent-card.json`, `/api/openapi.json`), and stdio MCP server. | [`src/app/api/[[...route]]/route.ts#L52-L192`](src/app/api/[[...route]]/route.ts#L52-L192), [`src/mcp/server.ts#L16-L76`](src/mcp/server.ts#L16-L76), [`src/app/skill.md/route.ts`](src/app/skill.md/route.ts) | All discovery routes + `/api/simulate` return HTTP `200` cleanly in `npm run test:sepolia` |
| **ERC-8004 Identity & Reputation** | Standard EIP-712 / ERC-8004 registration payload (`IdentityRegistry 0x8004A169...`) and external reputation feedback (`ReputationRegistry 0x8004BAa1...`). | [`src/lib/erc8004.ts#L24-L113`](src/lib/erc8004.ts#L24-L113) | Ready for 1-call registration from `AGENT_VERIFIED` (`0x2372bC99136BC7501dD1b6Ce409d8E42b821b3ff`) on Celo Mainnet |

---

## Architecture & UX Surfaces

- `/` — **Mohar Workbench (`src/components/MoharWorkbench.tsx`)**: Obsidian Mint & Champagne Gold workbench featuring the **Live Apple-Pay Agent Firewall & Android Biometric Co-Signer (`POST /api/v1/checkout-intent`)**, **Self Agent ID Gate** (real `SelfAgent` cryptographic signatures, `403` / `200 Free` / `429 Sibling` / `Live x402 $0.002`), **Agent Vault Orientation vs Blackout viewer**, **Altana Session Guardrail ledger**, and **Live Textile FX Calculator**.
- `/store` — **Protected Checkout & Self-Serve Seller Catalog (`src/app/store/page.tsx`)**: List real digital products (`POST /api/merchants/listings`), validate cards/mock `av_*` tokens, and unlock stored license keys & deliverables (`POST /api/store/checkout`).
- `/proof` — **Public Proof Ledger (`src/app/proof/page.tsx`)**: Live transaction receipts separated into **Builder Self-Tests** and **Independent External Users**, with direct Celo Blockscout / Celoscan links.
- `android/` — **Native 120 FPS Liquid Glass Android Hardware Biometric Co-Signer**: Kotlin + Jetpack Compose + custom AGSL optical glass shaders + `androidx.biometric.BiometricPrompt` (`BIOMETRIC_STRONG | DEVICE_CREDENTIAL`) that pops live whenever an AI agent exceeds its daily cap or attempts a prompt-injection attack, with 1-tap **Co-Sign with Fingerprint** or **Reject & Freeze (HTTP 423)**.
- `AGENT.md` — Automated reviewer & agent discovery guide (offline verification commands, expected `200`/`402`/`403`/`423`/`429` route statuses, and zero-key Mainnet verification).

---

## Quickstart

```bash
# 1. Install dependencies
npm ci

# 2. Verify 0 critical / 0 high production vulnerabilities
npm audit --omit=dev

# 3. Run unit & integration suite (100% offline, zero keys, zero ports)
npm run typecheck
npm test

# 4. Build and start the web app
npm run build
npm run start

# 5. Zero-key public Celo Mainnet proof verification
npm run verify:mainnet
```

### Verification Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run verify:claims` | Verifies 5 live Textile FX corridors, decodes ERC-8021 calldata suffixes on recorded on-chain tx hashes, and summarizes Vault + Altana proofs. |
| `npm run demo:vault` | Connects to `wss://proxy.agentvault.io/v1`, executes a live mock-token login fill on `news.ycombinator.com/login`, verifies `blackout` redaction and `sensitive_data_blocked`. |
| `npm run demo:altana` | Creates/loads Altana Smart Wallet `0xD4f1F304...77d1`, grants a `$5/day` scoped session key, executes an ERC-8021 tagged `0.05 USDC` transfer, triggers `spend_limit_exceeded`, and executes 1-tx `revokeSession`. |
| `npm run test:sepolia` | Hits all discovery endpoints, runs `/api/simulate`, verifies `403` unverified gate, and settles live `$0.002` + `$0.050` x402 USDC payments against `http://localhost:3000`. |
| `npm run mcp` | Launches the stdio MCP server (`mohar_list_deals`, `mohar_quote_corridor`, `mohar_verify_status`). |

---

## 1-Env-Var Switch to Celo Mainnet (`42220`)

`src/config/networks.ts` swaps facilitator URLs, Self Registry (`0xaC3DF9AB...944`), Self Agent Visa (`0xCa97f758...109`), ERC-8004 registries, Altana KeyStore, USDC/USDT EIP-712 domains, and explorer URLs cleanly on `CELO_NETWORK`:

1. Set `CELO_NETWORK=mainnet` in `.env.local` (or hosting environment).
2. Point `X402_API_KEY` and `X402_SELLER_PAY_TO` (`0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1`) at funded Celo Mainnet USDC/CELO.
3. Fund `AGENT_VERIFIED` (`0x2372bC99136BC7501dD1b6Ce409d8E42b821b3ff`) and `ALTANA_OWNER` on Celo Mainnet (`chainId 42220`), enroll Self Agent ID + ERC-8004 identity on Mainnet, and restart (`npm run build && npm run start`).
