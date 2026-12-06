import { loadLocalEnv } from "../src/config/env";
import { runAltanaFullProof } from "../src/lib/altana-wallet";

async function main() {
  loadLocalEnv();
  console.log("Running live Altana Smart Agentic Wallet proof...");
  const res = await runAltanaFullProof();
  console.log(
    JSON.stringify(
      {
        ...res,
        serializedSession: res.serializedSession ? "[REDACTED_SESSION_STORED]" : null,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
