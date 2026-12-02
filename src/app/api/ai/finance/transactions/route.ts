import { Prisma } from "@prisma/client";
import { aiListFinanceTransactions } from "@/lib/ai-api/finance-ledger-queries";
import { parseIsoDateParam } from "@/lib/ai-api/finance-transaction-rows";
import { guardAiApiRequest, parseLimitParam } from "@/lib/ai-api/guard";
import { aiApiError, aiApiOk } from "@/lib/ai-api/response";

const AMOUNT = /^\d{1,16}(\.\d{1,2})?$/;

/**
 * Mutasi finance per transaksi (baris jurnal) — read-only untuk Odysseus/MCP.
 * Dipakai rekonsiliasi mutasi bank vs jurnal DCC.
 */
export async function GET(req: Request) {
  const guard = guardAiApiRequest(req);
  if (!guard.ok) return guard.response;

  const params = new URL(req.url).searchParams;

  const fromRaw = params.get("from");
  const toRaw = params.get("to");
  const from = fromRaw ? parseIsoDateParam(fromRaw) : undefined;
  const to = toRaw ? parseIsoDateParam(toRaw) : undefined;
  if (from === null || to === null) {
    return aiApiError(
      "Parameter `from`/`to` harus tanggal valid berformat YYYY-MM-DD.",
      400,
    );
  }

  const directionRaw = params.get("direction") ?? "all";
  if (directionRaw !== "in" && directionRaw !== "out" && directionRaw !== "all") {
    return aiApiError("Parameter `direction` harus in, out, atau all.", 400);
  }

  const amountRaw = params.get("amount");
  if (amountRaw && !AMOUNT.test(amountRaw)) {
    return aiApiError(
      "Parameter `amount` harus angka positif tanpa pemisah ribuan, mis. 1250000.",
      400,
    );
  }

  const offsetRaw = Number(params.get("offset") ?? 0);
  if (!Number.isInteger(offsetRaw) || offsetRaw < 0) {
    return aiApiError("Parameter `offset` harus bilangan bulat ≥ 0.", 400);
  }

  const data = await aiListFinanceTransactions(guard.ctx.role, {
    from,
    to,
    accountCode: params.get("accountCode") ?? undefined,
    direction: directionRaw,
    amount: amountRaw ? new Prisma.Decimal(amountRaw) : undefined,
    q: params.get("q") ?? undefined,
    includeDrafts: params.get("includeDrafts") === "true",
    limit: parseLimitParam(params.get("limit"), 100, 200),
    offset: offsetRaw,
  });

  if ("error" in data && typeof data.error === "string") {
    return aiApiError(data.error, 400);
  }
  return aiApiOk(data, guard.ctx.role);
}
