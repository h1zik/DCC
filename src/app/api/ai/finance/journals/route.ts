import {
  aiCreateJournalDraft,
  JournalWriteError,
} from "@/lib/ai-api/finance-journal-write";
import { handleJournalWrite } from "@/lib/ai-api/finance-journal-write-route";
import { parseJournalDraftPayload } from "@/lib/ai-api/finance-journal-write-schema";

/**
 * Buat DRAF jurnal dari MCP (tool `create_journal_entry`). Satu-satunya jalur
 * tulis di `/api/ai` bersama `journals/delete` — butuh `AI_FINANCE_WRITE_TOKEN`,
 * bukan token baca. Tidak pernah memposting: posting tetap di aplikasi.
 */
export async function POST(req: Request) {
  return handleJournalWrite(req, async (body) => {
    const parsed = parseJournalDraftPayload(body);
    if (!parsed.ok) throw new JournalWriteError(parsed.error, 400);
    return aiCreateJournalDraft(parsed.data);
  });
}
