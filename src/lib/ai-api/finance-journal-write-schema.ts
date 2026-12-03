import { Prisma } from "@prisma/client";
import { z } from "zod";
import { parseIsoDateParam } from "./finance-transaction-rows";

/**
 * Validasi payload "buat draf jurnal" dari API tulis (MCP) — fungsi murni
 * (tanpa Prisma client) supaya bisa diuji tanpa DB. Pesan error ditujukan ke
 * klien AI: sebut baris ke berapa dan apa yang harus diperbaiki.
 *
 * Aturan double-entry di sini mengikuti `normalizeBalancedLines`
 * (`src/lib/finance-journal-post.ts`), yang tetap dijalankan sekali lagi saat
 * menyimpan sebagai penentu akhir.
 */

export const JOURNAL_DRAFT_MAX_LINES = 100;
const REFERENCE_MIN = 3;
const REFERENCE_MAX = 120;
const AMOUNT = /^\d{1,16}(\.\d{1,2})?$/;

/** Nominal apa adanya dari klien: angka atau string angka tanpa pemisah ribuan. */
const rawAmount = z.union([z.number(), z.string()]).optional().nullable();

const lineSchema = z.object({
  accountCode: z.string().trim().min(1).max(40),
  debit: rawAmount,
  credit: rawAmount,
  memo: z.string().max(500).optional().nullable(),
  brand: z.string().max(120).optional().nullable(),
});

const payloadSchema = z.object({
  entryDate: z.string(),
  reference: z.string(),
  memo: z.string().max(2000).optional().nullable(),
  lines: z.array(lineSchema),
});

export type JournalDraftLine = {
  accountCode: string;
  /** String desimal ≤ 2 angka di belakang koma; "0" bila sisi ini kosong. */
  debit: string;
  credit: string;
  memo: string | null;
  brand: string | null;
};

export type JournalDraftPayload = {
  /** UTC-midnight — konvensi `entryDate`. */
  entryDate: Date;
  reference: string;
  memo: string | null;
  lines: JournalDraftLine[];
  /** Total debit (= total kredit) sebagai string desimal. */
  total: string;
};

export type JournalDraftParseResult =
  | { ok: true; data: JournalDraftPayload }
  | { ok: false; error: string };

function fail(error: string): JournalDraftParseResult {
  return { ok: false, error };
}

/**
 * Ubah nominal mentah ke `Decimal`. `null` = tidak valid. Angka JS dicek lewat
 * bentuk string-nya, jadi `0.1 + 0.2` (banyak desimal) atau `1e21` (notasi
 * eksponen) ditolak alih-alih dibulatkan diam-diam.
 */
function parseAmount(value: unknown): Prisma.Decimal | null {
  if (value === undefined || value === null || value === "") {
    return new Prisma.Decimal(0);
  }
  const text = typeof value === "number" ? String(value) : String(value).trim();
  if (!AMOUNT.test(text)) return null;
  return new Prisma.Decimal(text);
}

function clean(s: string | null | undefined): string | null {
  const t = s?.trim();
  return t ? t : null;
}

export function parseJournalDraftPayload(
  raw: unknown,
  now: Date = new Date(),
): JournalDraftParseResult {
  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.length ? ` (${issue.path.join(".")})` : "";
    return fail(`Payload tidak valid${where}: ${issue?.message ?? "format salah"}.`);
  }
  const input = parsed.data;

  const entryDate = parseIsoDateParam(input.entryDate.trim());
  if (!entryDate) {
    return fail("`entryDate` harus tanggal valid berformat YYYY-MM-DD.");
  }
  // Pagar salah ketik tahun (mis. 2206 atau 1926) — draf di tahun yang keliru
  // mudah terlewat saat diperiksa.
  const maxDate = new Date(now.getTime() + 366 * 24 * 60 * 60 * 1000);
  if (entryDate.getUTCFullYear() < 2000 || entryDate > maxDate) {
    return fail(
      "`entryDate` di luar rentang wajar (tahun 2000 s.d. satu tahun dari hari ini).",
    );
  }

  const reference = input.reference.trim().replace(/\s+/g, " ");
  if (reference.length < REFERENCE_MIN || reference.length > REFERENCE_MAX) {
    return fail(
      `\`reference\` wajib diisi, ${REFERENCE_MIN}–${REFERENCE_MAX} karakter, dan unik per jurnal ` +
        "(mis. nomor bukti atau kode transaksi).",
    );
  }

  if (input.lines.length < 2) {
    return fail("Minimal dua baris untuk double-entry.");
  }
  if (input.lines.length > JOURNAL_DRAFT_MAX_LINES) {
    return fail(`Maksimal ${JOURNAL_DRAFT_MAX_LINES} baris per jurnal.`);
  }

  let debitSum = new Prisma.Decimal(0);
  let creditSum = new Prisma.Decimal(0);
  const lines: JournalDraftLine[] = [];

  for (const [i, line] of input.lines.entries()) {
    const no = i + 1;
    const debit = parseAmount(line.debit);
    const credit = parseAmount(line.credit);
    if (!debit || !credit) {
      return fail(
        `Baris ${no}: nominal harus angka tidak negatif tanpa pemisah ribuan, ` +
          "maksimal 2 desimal (mis. 1250000 atau 1250000.50).",
      );
    }
    if (debit.gt(0) && credit.gt(0)) {
      return fail(
        `Baris ${no}: satu baris tidak boleh debit dan kredit bersamaan — pecah jadi dua baris.`,
      );
    }
    if (debit.lte(0) && credit.lte(0)) {
      return fail(`Baris ${no}: isi nominal debit atau kredit (lebih dari 0).`);
    }
    debitSum = debitSum.plus(debit);
    creditSum = creditSum.plus(credit);
    lines.push({
      accountCode: line.accountCode,
      debit: debit.toFixed(2),
      credit: credit.toFixed(2),
      memo: clean(line.memo),
      brand: clean(line.brand),
    });
  }

  if (!debitSum.equals(creditSum)) {
    return fail(
      `Jurnal tidak seimbang: total debit ${debitSum.toFixed(2)}, total kredit ${creditSum.toFixed(2)}.`,
    );
  }

  return {
    ok: true,
    data: {
      entryDate,
      reference,
      memo: clean(input.memo),
      lines,
      total: debitSum.toFixed(2),
    },
  };
}

const deleteSchema = z
  .object({
    entryId: z.string().trim().min(1).max(64).optional().nullable(),
    reference: z.string().trim().min(1).max(REFERENCE_MAX).optional().nullable(),
  })
  .refine((v) => Boolean(v.entryId) !== Boolean(v.reference), {
    message: "Isi tepat satu: `entryId` atau `reference`.",
  });

export type JournalDraftDeleteTarget =
  | { entryId: string; reference?: undefined }
  | { reference: string; entryId?: undefined };

export function parseJournalDraftDeleteTarget(
  raw: unknown,
):
  | { ok: true; data: JournalDraftDeleteTarget }
  | { ok: false; error: string } {
  const parsed = deleteSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Payload tidak valid.",
    };
  }
  const { entryId, reference } = parsed.data;
  return {
    ok: true,
    data: entryId
      ? { entryId }
      : { reference: reference!.replace(/\s+/g, " ") },
  };
}
