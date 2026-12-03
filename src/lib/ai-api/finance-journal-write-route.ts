import "server-only";

import { revalidatePath } from "next/cache";
import { JournalWriteError } from "./finance-journal-write";
import { guardAiApiWriteRequest } from "./guard";
import { aiApiError, aiApiOk } from "./response";

/** Batas ukuran body — 100 baris jurnal jauh di bawah ini. */
const MAX_BODY_BYTES = 256 * 1024;

/**
 * Kerangka bersama route TULIS jurnal: guard token tulis → baca JSON →
 * jalankan → petakan error. Error tak terduga (DB, bug) dicatat di server dan
 * dibalas generik supaya detail internal tidak bocor ke klien.
 */
export async function handleJournalWrite(
  req: Request,
  run: (body: unknown) => Promise<unknown>,
): Promise<Response> {
  const guard = guardAiApiWriteRequest(req);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) {
      return aiApiError("Body terlalu besar.", 413);
    }
    body = JSON.parse(text);
  } catch {
    return aiApiError("Body harus JSON yang valid.", 400);
  }

  try {
    const data = await run(body);
    // Daftar draf & lencana jumlah draf di halaman jurnal / beranda finance.
    revalidatePath("/finance/journals");
    revalidatePath("/finance");
    return aiApiOk(data);
  } catch (err) {
    if (err instanceof JournalWriteError) {
      return aiApiError(err.message, err.status);
    }
    console.error("[ai-api] finance journal write gagal:", err);
    return aiApiError("Gagal memproses jurnal — coba lagi atau hubungi admin DCC.", 500);
  }
}
