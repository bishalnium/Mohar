import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { loadLocalEnv } from "../config/env";
import { MERCHANT_DEALS } from "../lib/deals";
import { getCorridorQuote } from "../lib/textile";
import { readLedger } from "../lib/store";

loadLocalEnv();

const server = new Server(
  { name: "mohar-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "mohar_list_deals",
      description: "List regional merchant deals and instant local-currency rebates on Mohar.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "mohar_quote_corridor",
      description: "Fetch a live Textile FX v2 quote from USD₮ to wARS, wBRL, IDRX, or cNGN.",
      inputSchema: {
        type: "object",
        properties: {
          corridor: { type: "string", enum: ["wARS", "wBRL", "IDRX", "cNGN", "wCOP"] },
          sellAmountUsdt: { type: "string" },
        },
        required: ["corridor"],
      },
    },
    {
      name: "mohar_verify_status",
      description: "Inspect Mohar on-chain proofs, Altana session guardrails, and Agent Vault state.",
      inputSchema: { type: "object", properties: {} },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  if (req.params.name === "mohar_list_deals") {
    return { content: [{ type: "text", text: JSON.stringify(MERCHANT_DEALS, null, 2) }] };
  }
  if (req.params.name === "mohar_quote_corridor") {
    const args = (req.params.arguments || {}) as {
      corridor?: "wARS" | "wBRL" | "IDRX" | "cNGN" | "wCOP";
      sellAmountUsdt?: string;
    };
    const quote = await getCorridorQuote(args.corridor || "wBRL", args.sellAmountUsdt || "5.00");
    return { content: [{ type: "text", text: JSON.stringify(quote, null, 2) }] };
  }
  if (req.params.name === "mohar_verify_status") {
    const ledger = await readLedger();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              vaultProof: ledger.vaultProof,
              altanaProof: ledger.altanaProof,
              erc8004: ledger.erc8004,
              recentReceipts: ledger.receipts.slice(0, 5),
            },
            null,
            2
          ),
        },
      ],
    };
  }
  throw new Error(`Unknown tool: ${req.params.name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
