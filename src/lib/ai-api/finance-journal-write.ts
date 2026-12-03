import "server-only";

import { FinanceAuditAction, FinanceJournalStatus, Prisma } from "@prisma/client";
import { logFinanceAudit } from "@/lib/finance-audit";
import { normalizeBalancedLines } from "@/lib/finance-journal-post";
import { findPeriodLockForDate } from "@/lib/finance-period-lock";
import { removeFinanceAttachmentsBestEffort } from "@/lib/finance-uploads";
import { prisma } from "@/lib/prisma";
import type {
  JournalDraftDeleteTarget,
  JournalDraftPayload,
} from "./finance-journal-write-schema";
import {
  ensureMcpJournalUserId,
  findMcpJournalUserId,
  MCP_JOURNAL_USER_NAME,
} from "./finance-service-user";
import { toIsoDate } from "./finance-transaction-rows";

/**
 * Jalur TULIS finance untuk MCP: buat & hapus DRAF jurnal — tidak pernah
 * memposting. Draf tidak masuk laporan mana pun (semua laporan memfilter
 * `status: POSTED`); pemeriksaan dan posting tetap dilakukan tim Finance di
 * aplikasi, lewat alur posting biasa (nomor jurnal, kunci periode, audit).
 *
 * Bebas sesi: pemanggil (route `/api/ai/finance/journals`) sudah lolos
 * `guardAiApiWriteRequest`. Pemilik jurnal = akun layanan "Claude (MCP)".
 */

/** Error yang pesannya aman & berguna untuk dikembalikan ke klien. */
export class JournalWriteError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 403 | 404 | 409,
  ) {
    super(message);
    this.name = "JournalWriteError";
  }
}

const DRAFT_NOTE =
  "Jurnal berstatus DRAFT: belum masuk laporan sampai diperiksa dan diposting tim Finance di DCC.";

const entrySelect = {
  id: true,
  entryDate: true,
  reference: true,
  memo: true,
  status: true,
  entryNumber: true,
  createdBy: { select: { name: true, email: true } },
  lines: {
    orderBy: { id: "asc" },
    select: {
      memo: true,
      debitBase: true,
      creditBase: true,
      account: { select: { code: true, name: true } },
      brand: { select: { name: true } },
    },
  },
} satisfies Prisma.FinanceJournalEntrySelect;

type EntryRow = Prisma.FinanceJournalEntryGetPayload<{
  select: typeof entrySelect;
}>;

function num(d: Prisma.Decimal): number {
  return Number(d.toString());
}

function appOrigin(): string | null {
  const raw = process.env.NEXTAUTH_URL?.trim().replace(/\/+$/, "");
  return raw || null;
}

/** Tautan ke editor jurnal — hanya untuk jurnal yang masih ada. */
function entryLink(entryId: string) {
  const path = `/finance/journals/${entryId}`;
  const origin = appOrigin();
  return { path, ...(origin ? { url: `${origin}${path}` } : {}) };
}

function summarize(entry: EntryRow) {
  const zero = new Prisma.Decimal(0);
  const totalDebit = entry.lines.reduce((s, l) => s.plus(l.debitBase), zero);
  const totalCredit = entry.lines.reduce((s, l) => s.plus(l.creditBase), zero);
  return {
    entryId: entry.id,
    status: entry.status,
    ...(entry.entryNumber ? { entryNumber: entry.entryNumber } : {}),
    entryDate: toIsoDate(entry.entryDate),
    ...(entry.reference ? { reference: entry.reference } : {}),
    ...(entry.memo ? { memo: entry.memo } : {}),
    currency: "IDR",
    totalDebit: num(totalDebit),
    totalCredit: num(totalCredit),
    lineCount: entry.lines.length,
    lines: entry.lines.map((l) => ({
      account: `${l.account.code} ${l.account.name}`,
      ...(l.debitBase.gt(0)
        ? { debit: num(l.debitBase) }
        : { credit: num(l.creditBase) }),
      ...(l.memo ? { memo: l.memo } : {}),
      ...(l.brand ? { brand: l.brand.name } : {}),
    })),
    createdBy: entry.createdBy.name ?? entry.createdBy.email,
  };
}

async function assertPeriodOpen(
  entryDate: Date,
  db: Prisma.TransactionClient,
  action: string,
) {
  const lock = await findPeriodLockForDate(entryDate, db);
  if (!lock) return;
  const label = `${String(lock.month).padStart(2, "0")}-${lock.year}`;
  throw new JournalWriteError(
    `Periode ${label} sudah dikunci (tutup buku), jadi ${action}. ` +
      "Minta tim Finance membuka kunci periode, atau pakai tanggal di periode yang masih terbuka.",
    409,
  );
}

/** Kode akun → id, sekaligus menolak akun yang tidak boleh dipakai jalur ini. */
async function resolveAccounts(codes: string[]) {
  const unique = [...new Set(codes)];
  const accounts = await prisma.financeLedgerAccount.findMany({
    where: { code: { in: unique } },
    select: {
      id: true,
      code: true,
      name: true,
      isActive: true,
      isApControl: true,
      isArControl: true,
    },
  });
  const byCode = new Map(accounts.map((a) => [a.code, a]));

  const missing = unique.filter((c) => !byCode.has(c));
  if (missing.length) {
    throw new JournalWriteError(
      `Kode akun tidak ditemukan: ${missing.join(", ")}. ` +
        "Panggil list_finance_accounts untuk daftar kode yang valid.",
      400,
    );
  }
  const inactive = accounts.filter((a) => !a.isActive);
  if (inactive.length) {
    throw new JournalWriteError(
      `Akun nonaktif tidak bisa dipakai: ${inactive.map((a) => `${a.code} ${a.name}`).join(", ")}.`,
      400,
    );
  }
  // Baris hutang/piutang usaha wajib membawa data tagihan/invoice (vendor,
  // nomor dokumen, jatuh tempo) yang hanya bisa diisi di editor jurnal.
  const control = accounts.filter((a) => a.isApControl || a.isArControl);
  if (control.length) {
    throw new JournalWriteError(
      `Akun hutang/piutang usaha (${control.map((a) => `${a.code} ${a.name}`).join(", ")}) ` +
        "butuh data tagihan/invoice, jadi tidak bisa diisi lewat MCP. Minta tim Finance " +
        "menginput jurnal ini langsung di DCC.",
      400,
    );
  }
  return byCode;
}

/** Nama brand (tanpa peduli huruf besar/kecil) → id. Nama harus cocok persis. */
async function resolveBrands(names: string[]) {
  const wanted = [...new Set(names.map((n) => n.toLowerCase()))];
  const byName = new Map<string, string>();
  if (!wanted.length) return byName;

  const brands = await prisma.brand.findMany({
    where: {
      OR: wanted.map((n) => ({
        name: { equals: n, mode: "insensitive" as const },
      })),
    },
    select: { id: true, name: true },
  });
  const ambiguous = new Set<string>();
  for (const b of brands) {
    const key = b.name.toLowerCase();
    if (byName.has(key)) ambiguous.add(b.name);
    byName.set(key, b.id);
  }
  if (ambiguous.size) {
    throw new JournalWriteError(
      `Nama brand ganda di DCC: ${[...ambiguous].join(", ")} — kosongkan brand pada baris itu ` +
        "dan biarkan tim Finance memilihnya di editor.",
      400,
    );
  }
  const missing = wanted.filter((n) => !byName.has(n));
  if (missing.length) {
    throw new JournalWriteError(
      `Brand tidak ditemukan: ${missing.join(", ")}. Panggil list_brands untuk nama yang valid, ` +
        "atau kosongkan brand.",
      400,
    );
  }
  return byName;
}

function isExternalRefConflict(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

function duplicateResult(entry: EntryRow) {
  return {
    created: false as const,
    ...summarize(entry),
    ...entryLink(entry.id),
    note:
      "Jurnal dengan reference ini SUDAH ADA — tidak ada yang dibuat atau diubah; data di atas " +
      "adalah jurnal yang tersimpan. Bila ini transaksi lain, pakai reference yang berbeda." +
      (entry.status === FinanceJournalStatus.DRAFT ? ` ${DRAFT_NOTE}` : ""),
  };
}

export async function aiCreateJournalDraft(payload: JournalDraftPayload) {
  // Idempotensi: reference yang sama tidak pernah menghasilkan jurnal kedua,
  // juga bila jurnal pertamanya sudah diposting Finance.
  const existing = await prisma.financeJournalEntry.findUnique({
    where: { externalRef: payload.reference },
    select: entrySelect,
  });
  if (existing) return duplicateResult(existing);

  const accountByCode = await resolveAccounts(
    payload.lines.map((l) => l.accountCode),
  );
  const brandByName = await resolveBrands(
    payload.lines.flatMap((l) => (l.brand ? [l.brand] : [])),
  );

  // Penentu akhir aturan double-entry — sumber yang sama dengan jalur POSTED.
  let rows: ReturnType<typeof normalizeBalancedLines>["rows"];
  try {
    ({ rows } = normalizeBalancedLines(
      payload.lines.map((l) => ({
        accountId: accountByCode.get(l.accountCode)!.id,
        debit: l.debit,
        credit: l.credit,
        memo: l.memo,
        brandId: l.brand ? brandByName.get(l.brand.toLowerCase())! : null,
      })),
    ));
  } catch (err) {
    throw new JournalWriteError(
      err instanceof Error ? err.message : "Baris jurnal tidak valid.",
      400,
    );
  }

  const createdById = await ensureMcpJournalUserId();

  try {
    const entry = await prisma.$transaction(async (tx) => {
      // Di dalam transaksi supaya tidak balapan dengan penguncian periode.
      await assertPeriodOpen(
        payload.entryDate,
        tx,
        "jurnal bertanggal di periode itu tidak bisa dibuat",
      );
      return tx.financeJournalEntry.create({
        data: {
          entryDate: payload.entryDate,
          reference: payload.reference,
          externalRef: payload.reference,
          memo: payload.memo,
          status: FinanceJournalStatus.DRAFT,
          createdById,
          lines: { create: rows },
        },
        select: entrySelect,
      });
    });
    return {
      created: true as const,
      ...summarize(entry),
      ...entryLink(entry.id),
      note: DRAFT_NOTE,
    };
  } catch (err) {
    // Dua permintaan identik datang bersamaan: indeks unik `externalRef`
    // menolak yang kedua — kembalikan jurnal milik pemenang.
    if (isExternalRefConflict(err)) {
      const raced = await prisma.financeJournalEntry.findUnique({
        where: { externalRef: payload.reference },
        select: entrySelect,
      });
      if (raced) return duplicateResult(raced);
    }
    throw err;
  }
}

export async function aiDeleteJournalDraft(target: JournalDraftDeleteTarget) {
  const entry = await prisma.financeJournalEntry.findUnique({
    where: target.entryId
      ? { id: target.entryId }
      : { externalRef: target.reference },
    select: {
      ...entrySelect,
      createdById: true,
      lines: {
        orderBy: { id: "asc" },
        select: {
          ...entrySelect.lines.select,
          attachments: { select: { url: true } },
        },
      },
    },
  });
  if (!entry) {
    throw new JournalWriteError(
      "Jurnal tidak ditemukan. Hanya draf yang dibuat lewat MCP yang bisa dicari dengan reference.",
      404,
    );
  }

  // Hanya draf milik akun layanan — jurnal buatan orang tidak pernah bisa
  // dihapus dari luar aplikasi.
  const serviceUserId = await findMcpJournalUserId();
  if (!serviceUserId || entry.createdById !== serviceUserId) {
    throw new JournalWriteError(
      `Jurnal ini tidak dibuat oleh ${MCP_JOURNAL_USER_NAME}, jadi tidak bisa dihapus lewat MCP.`,
      403,
    );
  }
  if (entry.status !== FinanceJournalStatus.DRAFT) {
    throw new JournalWriteError(
      `Jurnal sudah diposting${entry.entryNumber ? ` (${entry.entryNumber})` : ""} dan tidak bisa dihapus. ` +
        "Koreksi dilakukan tim Finance di DCC lewat jurnal pembalik.",
      409,
    );
  }

  await prisma.$transaction(async (tx) => {
    await assertPeriodOpen(
      entry.entryDate,
      tx,
      "draf di periode itu tidak bisa dihapus",
    );
    // Compare-and-set: bila Finance memposting draf ini di sela-sela, jangan
    // sampai jurnal POSTED ikut terhapus.
    const deleted = await tx.financeJournalEntry.deleteMany({
      where: {
        id: entry.id,
        status: FinanceJournalStatus.DRAFT,
        createdById: serviceUserId,
      },
    });
    if (deleted.count === 0) {
      throw new JournalWriteError(
        "Jurnal baru saja diposting atau dihapus dari DCC — tidak ada yang dihapus.",
        409,
      );
    }
    await logFinanceAudit(tx, {
      action: FinanceAuditAction.DRAFT_DELETE,
      actorId: serviceUserId,
      entityId: entry.id,
      detail: `[MCP] ${entry.memo ?? entry.reference ?? "draf jurnal"}`,
    });
  });

  await removeFinanceAttachmentsBestEffort(
    entry.lines.flatMap((l) => l.attachments.map((a) => a.url)),
  );

  return {
    deleted: true as const,
    ...summarize(entry),
    note: "Draf dihapus permanen dari DCC.",
  };
}
