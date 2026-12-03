import { aiListFinanceAccounts } from "@/lib/ai-api/finance-ledger-queries";
import { guardAiApiRequest } from "@/lib/ai-api/guard";
import { aiApiOk } from "@/lib/ai-api/response";

/**
 * Bagan akun aktif (read-only) untuk Odysseus/MCP — sumber kode akun saat
 * Claude menyusun draf jurnal.
 */
export async function GET(req: Request) {
  const guard = guardAiApiRequest(req);
  if (!guard.ok) return guard.response;

  return aiApiOk(await aiListFinanceAccounts(guard.ctx.role), guard.ctx.role);
}
