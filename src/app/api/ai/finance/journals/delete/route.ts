import {
  aiDeleteJournalDraft,
  JournalWriteError,
} from "@/lib/ai-api/finance-journal-write";
import { handleJournalWrite } from "@/lib/ai-api/finance-journal-write-route";
import { parseJournalDraftDeleteTarget } from "@/lib/ai-api/finance-journal-write-schema";

/**
 * Hapus DRAF jurnal buatan MCP (tool `delete_journal_draft`). Jurnal buatan
 * orang dan jurnal yang sudah diposting selalu ditolak.
 */
export async function POST(req: Request) {
  return handleJournalWrite(req, async (body) => {
    const parsed = parseJournalDraftDeleteTarget(body);
    if (!parsed.ok) throw new JournalWriteError(parsed.error, 400);
    return aiDeleteJournalDraft(parsed.data);
  });
}
