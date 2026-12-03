import { describe, expect, it } from "vitest";
import {
  parseJournalDraftDeleteTarget,
  parseJournalDraftPayload,
} from "./finance-journal-write-schema";

/**
 * Payload "buat draf jurnal" dari MCP: semua yang salah harus ditolak DI SINI
 * dengan pesan yang bisa ditindaklanjuti klien AI, sebelum menyentuh DB.
 */

const NOW = new Date("2026-12-03T05:00:00.000Z");

function valid() {
  return {
    entryDate: "2026-12-01",
    reference: "BCA-2026-12-01-001",
    memo: "Bayar sewa gudang Desember",
    lines: [
      { accountCode: "6100", debit: 5_000_000 },
      { accountCode: "1110", credit: 5_000_000 },
    ],
  };
}

function errorOf(raw: unknown): string {
  const r = parseJournalDraftPayload(raw, NOW);
  if (r.ok) throw new Error("seharusnya ditolak");
  return r.error;
}

describe("parseJournalDraftPayload", () => {
  it("menerima jurnal seimbang dan menormalkan nilainya", () => {
    const r = parseJournalDraftPayload(valid(), NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.entryDate.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(r.data.reference).toBe("BCA-2026-12-01-001");
    expect(r.data.total).toBe("5000000.00");
    expect(r.data.lines).toEqual([
      { accountCode: "6100", debit: "5000000.00", credit: "0.00", memo: null, brand: null },
      { accountCode: "1110", debit: "0.00", credit: "5000000.00", memo: null, brand: null },
    ]);
  });

  it("menerima nominal string dan 2 desimal", () => {
    const r = parseJournalDraftPayload(
      {
        ...valid(),
        lines: [
          { accountCode: "6100", debit: "1250000.50", credit: 0 },
          { accountCode: "1110", debit: null, credit: "1250000.5" },
        ],
      },
      NOW,
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.total).toBe("1250000.50");
  });

  it("merapikan spasi di reference supaya kunci anti-dobel stabil", () => {
    const r = parseJournalDraftPayload(
      { ...valid(), reference: "  INV   2026/12  " },
      NOW,
    );
    expect(r.ok && r.data.reference).toBe("INV 2026/12");
  });

  it("menolak jurnal tidak seimbang dan menyebut kedua total", () => {
    const raw = valid();
    raw.lines[1]!.credit = 4_999_999;
    expect(errorOf(raw)).toMatch(/tidak seimbang.*5000000\.00.*4999999\.00/);
  });

  it("menolak baris debit dan kredit sekaligus, dengan nomor barisnya", () => {
    const raw = {
      ...valid(),
      lines: [
        { accountCode: "6100", debit: 100, credit: 100 },
        { accountCode: "1110", credit: 100 },
      ],
    };
    expect(errorOf(raw)).toMatch(/^Baris 1: .*debit dan kredit bersamaan/);
  });

  it("menolak baris tanpa nominal", () => {
    const raw = {
      ...valid(),
      lines: [{ accountCode: "6100", debit: 100 }, { accountCode: "1110" }],
    };
    expect(errorOf(raw)).toMatch(/^Baris 2: /);
  });

  it("menolak kurang dari dua baris", () => {
    expect(
      errorOf({ ...valid(), lines: [{ accountCode: "6100", debit: 100 }] }),
    ).toMatch(/Minimal dua baris/);
  });

  it.each([
    ["negatif", -100],
    ["pemisah ribuan", "1.250.000"],
    ["lebih dari 2 desimal", 100.123],
    ["galat pembulatan float", 0.1 + 0.2],
    ["notasi eksponen", 1e21],
    ["NaN", "NaN"],
    ["bukan angka", "seratus"],
  ])("menolak nominal %s", (_label, bad) => {
    const raw = {
      ...valid(),
      lines: [
        { accountCode: "6100", debit: bad },
        { accountCode: "1110", credit: 100 },
      ],
    };
    expect(errorOf(raw)).toMatch(/^(Baris 1: nominal|Payload tidak valid)/);
  });

  it.each(["2026-02-30", "01-12-2026", "2026-12-1", ""])(
    "menolak tanggal %j",
    (entryDate) => {
      expect(errorOf({ ...valid(), entryDate })).toMatch(/entryDate/);
    },
  );

  it("menolak tahun yang jelas salah ketik", () => {
    expect(errorOf({ ...valid(), entryDate: "1926-12-01" })).toMatch(/rentang wajar/);
    expect(errorOf({ ...valid(), entryDate: "2206-12-01" })).toMatch(/rentang wajar/);
  });

  it("mewajibkan reference", () => {
    expect(errorOf({ ...valid(), reference: "  " })).toMatch(/reference/);
    expect(errorOf({ ...valid(), reference: "x".repeat(121) })).toMatch(/reference/);
    const withoutRef: Record<string, unknown> = valid();
    delete withoutRef.reference;
    expect(errorOf(withoutRef)).toMatch(/Payload tidak valid \(reference\)/);
  });

  it("menolak payload yang bukan objek", () => {
    expect(errorOf(null)).toMatch(/Payload tidak valid/);
    expect(errorOf("jurnal")).toMatch(/Payload tidak valid/);
  });
});

describe("parseJournalDraftDeleteTarget", () => {
  it("menerima entryId saja atau reference saja", () => {
    expect(parseJournalDraftDeleteTarget({ entryId: "abc" })).toEqual({
      ok: true,
      data: { entryId: "abc" },
    });
    expect(parseJournalDraftDeleteTarget({ reference: " INV  1 " })).toEqual({
      ok: true,
      data: { reference: "INV 1" },
    });
  });

  it("menolak bila keduanya diisi atau keduanya kosong", () => {
    expect(parseJournalDraftDeleteTarget({}).ok).toBe(false);
    expect(
      parseJournalDraftDeleteTarget({ entryId: "abc", reference: "INV 1" }).ok,
    ).toBe(false);
  });
});
