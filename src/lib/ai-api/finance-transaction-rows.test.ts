import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  mapTransactionRow,
  parseIsoDateParam,
  type TransactionLineInput,
} from "./finance-transaction-rows";

const dec = (v: string | number) => new Prisma.Decimal(v);

const BANK = { code: "1102", name: "Bank BCA", tracksCashflow: true };
const BANK_2 = { code: "1103", name: "Bank Mandiri", tracksCashflow: true };
const EXPENSE = { code: "6101", name: "Beban Iklan", tracksCashflow: false };

type EntryLine = TransactionLineInput["entry"]["lines"][number];

function entryLine(
  id: string,
  account: EntryLine["account"],
  debit: number,
  credit: number,
  link: EntryLine["link"] = null,
): EntryLine {
  return { id, account, debitBase: dec(debit), creditBase: dec(credit), link };
}

/** Baris kas `self` di dalam jurnal berisi `lines` (harus memuat baris `self`). */
function makeLine(
  self: EntryLine,
  lines: EntryLine[],
  overrides: Partial<Omit<TransactionLineInput, "entry">> = {},
  entryOverrides: Partial<TransactionLineInput["entry"]> = {},
): TransactionLineInput {
  return {
    id: self.id,
    memo: null,
    debitBase: self.debitBase,
    creditBase: self.creditBase,
    currencyCode: "IDR",
    amountForeign: null,
    account: self.account,
    brand: null,
    _count: { attachments: 0, bankMatches: 0 },
    ...overrides,
    entry: {
      entryDate: new Date("2026-11-03T00:00:00.000Z"),
      entryNumber: "JE-2026-000123",
      reference: null,
      memo: null,
      status: "POSTED",
      createdBy: { name: "Rina", email: "rina@example.com" },
      reversesEntry: null,
      reversedBy: [],
      apPayments: [],
      arPayments: [],
      spendPayouts: [],
      lines,
      ...entryOverrides,
    },
  };
}

describe("parseIsoDateParam", () => {
  it("mem-parse YYYY-MM-DD menjadi UTC-midnight", () => {
    expect(parseIsoDateParam("2026-11-03")?.toISOString()).toBe(
      "2026-11-03T00:00:00.000Z",
    );
  });

  it("menolak format selain YYYY-MM-DD", () => {
    expect(parseIsoDateParam("03-11-2026")).toBeNull();
    expect(parseIsoDateParam("2026-11-3")).toBeNull();
    expect(parseIsoDateParam("2026-11-03T10:00:00Z")).toBeNull();
    expect(parseIsoDateParam("")).toBeNull();
    expect(parseIsoDateParam(null)).toBeNull();
  });

  it("menolak tanggal mustahil alih-alih menggesernya ke bulan berikut", () => {
    expect(parseIsoDateParam("2026-02-30")).toBeNull();
    expect(parseIsoDateParam("2026-13-01")).toBeNull();
  });
});

describe("mapTransactionRow", () => {
  it("uang keluar: kredit di bank, akun lawan beban", () => {
    const bank = entryLine("l1", BANK, 0, 1_250_000);
    const row = mapTransactionRow(
      makeLine(bank, [bank, entryLine("l2", EXPENSE, 1_250_000, 0)], {}, {
        memo: "Iklan Meta November",
        reference: "REQ-abc123",
      }),
    );

    expect(row).toEqual({
      date: "2026-11-03",
      entryNumber: "JE-2026-000123",
      account: "1102 Bank BCA",
      direction: "out",
      amount: 1_250_000,
      memo: "Iklan Meta November",
      reference: "REQ-abc123",
      counterAccounts: ["6101 Beban Iklan"],
      createdBy: "Rina",
    });
  });

  it("uang masuk: debit di bank, field kosong tidak ikut dikirim", () => {
    const bank = entryLine("l1", BANK, 500_000, 0);
    const row = mapTransactionRow(
      makeLine(bank, [
        bank,
        entryLine("l2", { code: "4101", name: "Penjualan", tracksCashflow: false }, 0, 500_000),
      ]),
    );

    expect(row.direction).toBe("in");
    expect(row.amount).toBe(500_000);
    expect(row).not.toHaveProperty("memo");
    expect(row).not.toHaveProperty("party");
    expect(row).not.toHaveProperty("isInternalTransfer");
    expect(row).not.toHaveProperty("status");
    expect(row).not.toHaveProperty("attachmentCount");
  });

  it("menandai transfer antar rekening di kedua sisinya", () => {
    const source = entryLine("l1", BANK, 0, 2_000_000);
    const target = entryLine("l2", BANK_2, 2_000_000, 0);
    const lines = [source, target];

    const out = mapTransactionRow(makeLine(source, lines));
    const inn = mapTransactionRow(makeLine(target, lines));

    expect(out).toMatchObject({ direction: "out", isInternalTransfer: true });
    expect(inn).toMatchObject({ direction: "in", isInternalTransfer: true });
  });

  it("biaya admin bank di jurnal yang sama bukan transfer", () => {
    const bank = entryLine("l1", BANK, 0, 6_500);
    const row = mapTransactionRow(
      makeLine(bank, [bank, entryLine("l2", EXPENSE, 6_500, 0)]),
    );
    expect(row).not.toHaveProperty("isInternalTransfer");
  });

  it("mengambil pihak & nomor dokumen dari link baris lawan dan pembayaran AP", () => {
    const bank = entryLine("l1", BANK, 0, 900_000);
    const ap = entryLine(
      "l2",
      { code: "2101", name: "Hutang Usaha", tracksCashflow: false },
      900_000,
      0,
      {
        partyName: null,
        docNumber: null,
        vendor: null,
        bill: { vendorName: "PT Maklon Jaya", billNumber: "INV-77" },
        invoice: null,
      },
    );
    const row = mapTransactionRow(
      makeLine(bank, [bank, ap], {}, {
        apPayments: [
          { bill: { vendorName: "PT Maklon Jaya", billNumber: "INV-77" } },
        ],
      }),
    );

    expect(row.party).toBe("PT Maklon Jaya");
    expect(row.docNumber).toBe("INV-77");
  });

  it("menandai jurnal pembalik dan jurnal yang sudah dibalik", () => {
    const bank = entryLine("l1", BANK, 100_000, 0);
    const lines = [bank, entryLine("l2", EXPENSE, 0, 100_000)];

    const reversal = mapTransactionRow(
      makeLine(bank, lines, {}, {
        reference: "REV-JE-2026-000100",
        reversesEntry: { entryNumber: "JE-2026-000100" },
      }),
    );
    const original = mapTransactionRow(
      makeLine(bank, lines, {}, {
        reversedBy: [{ entryNumber: "JE-2026-000124" }],
      }),
    );

    expect(reversal.reversesEntryNumber).toBe("JE-2026-000100");
    expect(original.reversedByEntryNumber).toBe("JE-2026-000124");
  });

  it("jurnal DRAFT, lampiran, kecocokan rekening koran, valas, dan gabungan memo", () => {
    const bank = entryLine("l1", BANK, 0, 1_600_000);
    const row = mapTransactionRow(
      makeLine(
        bank,
        [bank, entryLine("l2", EXPENSE, 1_600_000, 0)],
        {
          memo: "Termin 2",
          currencyCode: "USD",
          amountForeign: dec("100.00"),
          brand: { name: "Dominatus" },
          _count: { attachments: 2, bankMatches: 1 },
        },
        { status: "DRAFT", entryNumber: null, memo: "Bayar vendor" },
      ),
    );

    expect(row).toMatchObject({
      status: "DRAFT",
      memo: "Bayar vendor — Termin 2",
      brand: "Dominatus",
      foreign: { currencyCode: "USD", amount: 100 },
      attachmentCount: 2,
      matchedToBankStatement: true,
    });
    expect(row).not.toHaveProperty("entryNumber");
  });

  it("memotong daftar akun lawan pada jurnal dengan banyak baris", () => {
    const bank = entryLine("l1", BANK, 0, 800);
    const others = Array.from({ length: 8 }, (_, i) =>
      entryLine(
        `x${i}`,
        { code: `61${i}0`, name: `Beban ${i}`, tracksCashflow: false },
        100,
        0,
      ),
    );
    const row = mapTransactionRow(makeLine(bank, [bank, ...others]));

    expect(row.counterAccounts).toHaveLength(7);
    expect(row.counterAccounts?.at(-1)).toBe("+2 akun lain");
  });
});
