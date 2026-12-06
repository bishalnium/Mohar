import { loadLocalEnv } from "../src/config/env";
import {
  getSanitizedVaultCatalog,
  runLiveVaultSignInProof,
  runVaultBuyCheck,
} from "../src/lib/agent-vault";

async function main() {
  loadLocalEnv();
  console.log("1) Fetching sanitized Agent Vault token catalog...");
  const catalog = await getSanitizedVaultCatalog();
  console.log(JSON.stringify(catalog, null, 2));

  console.log("\n2) Running live @agentvault/playwright login isolation proof...");
  try {
    const signInProof = await runLiveVaultSignInProof("https://news.ycombinator.com/login");
    console.log("Sign-in proof:", JSON.stringify(signInProof, null, 2));
  } catch (err) {
    console.error("Sign-in proof error:", err instanceof Error ? err.message : err);
  }

  console.log("\n3) Probing Agent Vault Wallet cap refusal ($0.001 maxAmount vs $0.005 reddit route)...");
  const capAttempt = await runVaultBuyCheck({
    query: "celo",
    maxAmount: "0.001",
  });
  console.log("Vault wallet cap breach proof:", JSON.stringify(capAttempt, null, 2));

  console.log("\n4) Probing Agent Vault Wallet live Celo Mainnet payment ($0.01 maxAmount)...");
  const payAttempt = await runVaultBuyCheck({
    query: "celo",
    maxAmount: "0.01",
  });
  console.log("Vault wallet pay attempt:", JSON.stringify(payAttempt, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
