import { aiListFinanceCashAccounts } from "@/lib/ai-api/finance-ledger-queries";
import { guardAiApiRequest } from "@/lib/ai-api/guard";
import { aiApiOk } from "@/lib/ai-api/response";

/** Daftar akun kas/bank beserta saldo (read-only) untuk Odysseus/MCP. */
export async function GET(req: Request) {
  const guard = guardAiApiRequest(req);
  if (!guard.ok) return guard.response;

  const data = await aiListFinanceCashAccounts(guard.ctx.role);
  return aiApiOk(data, guard.ctx.role);
}
