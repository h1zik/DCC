/**
 * DB TEST — jalur tulis draf jurnal dari MCP.
 *
 * Jalan terhadap Postgres di DATABASE_URL (`npm run test:db`). Menguji hal
 * yang tidak bisa dibuktikan dengan mock: indeks unik `externalRef` sebagai
 * penahan input dobel (termasuk dua permintaan paralel), kunci periode, dan
 * pagar "hanya draf milik Claude (MCP)" saat menghapus.
 *
 * Self-contained: semua jurnal memakai reference berawalan MCP-DBTEST- dan
 * dibersihkan di akhir. JANGAN arahkan DATABASE_URL ke database produksi.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient, UserRole } from "@prisma/client";
import {
  aiCreateJournalDraft,
  aiDeleteJournalDraft,
  JournalWriteError,
} from "@/lib/ai-api/finance-journal-write";
import { parseJournalDraftPayload } from "@/lib/ai-api/finance-journal-write-schema";
import {
  MCP_JOURNAL_USER_EMAIL,
  MCP_JOURNAL_USER_NAME,
} from "@/lib/ai-api/finance-service-user";

const PREFIX = "MCP-DBTEST-";
const HUMAN_EMAIL = "finance.mcp-dbtest@test.local";
/** Periode yang dikunci khusus tes ini — jauh dari data nyata. */
const LOCKED = { year: 2001, month: 1 };
const prisma = new PrismaClient();

let humanId: string;
let codeA: string;
let codeB: string;
let controlCode: string | null = null;
let serviceUserExistedBefore = false;
let createdLock = false;

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function payload(
  reference: string,
  overrides: { amount?: number; entryDate?: string; codeA?: string } = {},
) {
  const amount = overrides.amount ?? 125_000.55;
  const parsed = parseJournalDraftPayload({
    entryDate: overrides.entryDate ?? today(),
    reference: `${PREFIX}${reference}`,
    memo: "tes otomatis — dihapus otomatis",
    lines: [
      { accountCode: overrides.codeA ?? codeA, debit: amount },
      { accountCode: codeB, credit: amount },
    ],
  });
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.data;
}

async function expectWriteError(run: Promise<unknown>, status: number) {
  const err = await run.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(JournalWriteError);
  expect((err as JournalWriteError).status).toBe(status);
  return (err as JournalWriteError).message;
}

beforeAll(async () => {
  serviceUserExistedBefore = Boolean(
    await prisma.user.findUnique({ where: { email: MCP_JOURNAL_USER_EMAIL } }),
  );

  const human = await prisma.user.upsert({
    where: { email: HUMAN_EMAIL },
    create: {
      email: HUMAN_EMAIL,
      name: "Finance MCP DB Test",
      role: UserRole.FINANCE,
      passwordHash: "!disabled-db-test-account",
    },
    update: {},
    select: { id: true },
  });
  humanId = human.id;

  const usable = await prisma.financeLedgerAccount.findMany({
    where: { isActive: true, isApControl: false, isArControl: false },
    take: 2,
    orderBy: { code: "asc" },
    select: { code: true },
  });
  if (usable.length < 2) {
    throw new Error(
      "CoA kosong — buka /finance sekali agar CoA ter-bootstrap, lalu ulangi.",
    );
  }
  codeA = usable[0]!.code;
  codeB = usable[1]!.code;

  const control = await prisma.financeLedgerAccount.findFirst({
    where: { isActive: true, OR: [{ isApControl: true }, { isArControl: true }] },
    select: { code: true },
  });
  controlCode = control?.code ?? null;

  const existingLock = await prisma.financePeriodLock.findUnique({
    where: { year_month: LOCKED },
  });
  if (!existingLock) {
    await prisma.financePeriodLock.create({
      data: { ...LOCKED, lockedById: humanId, reason: "tes otomatis MCP" },
    });
    createdLock = true;
  }
});

afterAll(async () => {
  const entries = await prisma.financeJournalEntry.findMany({
    where: { reference: { startsWith: PREFIX } },
    select: { id: true },
  });
  const serviceUser = await prisma.user.findUnique({
    where: { email: MCP_JOURNAL_USER_EMAIL },
    select: { id: true },
  });
  // Event audit tes ini: DRAFT_DELETE oleh akun layanan untuk draf ber-prefix.
  await prisma.financeAuditEvent.deleteMany({
    where: {
      OR: [
        { actorId: humanId },
        ...(serviceUser
          ? [{ actorId: serviceUser.id, detail: { contains: "tes otomatis" } }]
          : []),
      ],
    },
  });
  await prisma.financeJournalEntry.deleteMany({
    where: { id: { in: entries.map((e) => e.id) } },
  });
  if (createdLock) {
    await prisma.financePeriodLock.delete({ where: { year_month: LOCKED } });
  }
  await prisma.user.deleteMany({ where: { email: HUMAN_EMAIL } });
  // Akun layanan hanya dihapus bila tes ini yang membuatnya dan tidak ada
  // jurnal lain yang memakainya (FK Restrict akan menolak kalau masih dipakai).
  if (!serviceUserExistedBefore && serviceUser) {
    await prisma.user
      .delete({ where: { id: serviceUser.id } })
      .catch(() => undefined);
  }
  await prisma.$disconnect();
});

describe("MCP: buat draf jurnal", () => {
  it("menyimpan DRAFT milik Claude (MCP), tanpa nomor jurnal", async () => {
    const result = await aiCreateJournalDraft(payload("create"));

    expect(result.created).toBe(true);
    expect(result.status).toBe("DRAFT");
    expect(result.createdBy).toBe(MCP_JOURNAL_USER_NAME);
    expect(result.totalDebit).toBe(125000.55);
    expect(result.totalCredit).toBe(125000.55);
    expect(result.path).toBe(`/finance/journals/${result.entryId}`);

    const row = await prisma.financeJournalEntry.findUniqueOrThrow({
      where: { id: result.entryId },
      include: { lines: true, createdBy: true },
    });
    expect(row.status).toBe("DRAFT");
    expect(row.entryNumber).toBeNull();
    expect(row.postedAt).toBeNull();
    expect(row.externalRef).toBe(`${PREFIX}create`);
    expect(row.lines).toHaveLength(2);
    expect(row.createdBy.email).toBe(MCP_JOURNAL_USER_EMAIL);
    // Akun layanan tidak boleh bisa login maupun muncul sebagai anggota aktif.
    expect(row.createdBy.deactivatedAt).not.toBeNull();
  });

  it("reference yang sama tidak membuat jurnal kedua dan tidak menimpa isi", async () => {
    const first = await aiCreateJournalDraft(payload("idem", { amount: 1000 }));
    const second = await aiCreateJournalDraft(payload("idem", { amount: 9999 }));

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.entryId).toBe(first.entryId);
    expect(second.totalDebit).toBe(1000);
    expect(
      await prisma.financeJournalEntry.count({
        where: { externalRef: `${PREFIX}idem` },
      }),
    ).toBe(1);
  });

  it("dua permintaan paralel menghasilkan tepat satu jurnal", async () => {
    const results = await Promise.all([
      aiCreateJournalDraft(payload("race")),
      aiCreateJournalDraft(payload("race")),
      aiCreateJournalDraft(payload("race")),
    ]);

    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(new Set(results.map((r) => r.entryId)).size).toBe(1);
    expect(
      await prisma.financeJournalEntry.count({
        where: { externalRef: `${PREFIX}race` },
      }),
    ).toBe(1);
  });

  it("tetap menolak dobel setelah Finance mengganti reference yang terlihat", async () => {
    const first = await aiCreateJournalDraft(payload("edited"));
    await prisma.financeJournalEntry.update({
      where: { id: first.entryId },
      data: { reference: `${PREFIX}edited-by-finance` },
    });

    const again = await aiCreateJournalDraft(payload("edited"));
    expect(again.created).toBe(false);
    expect(again.entryId).toBe(first.entryId);
  });

  it("menolak kode akun yang tidak ada", async () => {
    const message = await expectWriteError(
      aiCreateJournalDraft(payload("bad-account", { codeA: "TIDAK-ADA-999" })),
      400,
    );
    expect(message).toContain("TIDAK-ADA-999");
    expect(
      await prisma.financeJournalEntry.count({
        where: { externalRef: `${PREFIX}bad-account` },
      }),
    ).toBe(0);
  });

  it("menolak akun kontrol hutang/piutang", async () => {
    if (!controlCode) return; // CoA lokal tanpa akun kontrol — tidak bisa diuji.
    await expectWriteError(
      aiCreateJournalDraft(payload("control", { codeA: controlCode })),
      400,
    );
  });

  it("menolak tanggal di periode terkunci", async () => {
    const message = await expectWriteError(
      aiCreateJournalDraft(payload("locked", { entryDate: "2001-01-15" })),
      409,
    );
    expect(message).toContain("01-2001");
    expect(
      await prisma.financeJournalEntry.count({
        where: { externalRef: `${PREFIX}locked` },
      }),
    ).toBe(0);
  });
});

describe("MCP: hapus draf jurnal", () => {
  it("menghapus draf miliknya (lewat reference) dan mencatat audit", async () => {
    const created = await aiCreateJournalDraft(payload("delete-me"));
    const result = await aiDeleteJournalDraft({
      reference: `${PREFIX}delete-me`,
    });

    expect(result.deleted).toBe(true);
    expect(result.entryId).toBe(created.entryId);
    expect(
      await prisma.financeJournalEntry.findUnique({
        where: { id: created.entryId },
      }),
    ).toBeNull();
    expect(
      await prisma.financeJournalLine.count({
        where: { entryId: created.entryId },
      }),
    ).toBe(0);

    const audit = await prisma.financeAuditEvent.findFirst({
      where: { entityId: created.entryId, action: "DRAFT_DELETE" },
      include: { actor: { select: { email: true } } },
    });
    expect(audit?.actor.email).toBe(MCP_JOURNAL_USER_EMAIL);

    // Reference bebas dipakai lagi setelah drafnya dihapus.
    const recreated = await aiCreateJournalDraft(payload("delete-me"));
    expect(recreated.created).toBe(true);
    expect(recreated.entryId).not.toBe(created.entryId);
  });

  it("menolak menghapus draf buatan orang", async () => {
    const human = await prisma.financeJournalEntry.create({
      data: {
        entryDate: new Date(`${today()}T00:00:00.000Z`),
        reference: `${PREFIX}human-draft`,
        memo: "tes otomatis — draf buatan orang",
        status: "DRAFT",
        createdById: humanId,
      },
      select: { id: true },
    });

    await expectWriteError(aiDeleteJournalDraft({ entryId: human.id }), 403);
    expect(
      await prisma.financeJournalEntry.findUnique({ where: { id: human.id } }),
    ).not.toBeNull();
  });

  it("menolak menghapus jurnal yang sudah diposting Finance", async () => {
    const created = await aiCreateJournalDraft(payload("posted"));
    // Simulasi posting oleh Finance (alur posting asli butuh sesi login).
    await prisma.financeJournalEntry.update({
      where: { id: created.entryId },
      data: { status: "POSTED", postedAt: new Date(), postedById: humanId },
    });

    await expectWriteError(
      aiDeleteJournalDraft({ entryId: created.entryId }),
      409,
    );
    const row = await prisma.financeJournalEntry.findUnique({
      where: { id: created.entryId },
    });
    expect(row?.status).toBe("POSTED");

    // Kirim ulang reference-nya: tetap tidak ada jurnal baru.
    const again = await aiCreateJournalDraft(payload("posted"));
    expect(again.created).toBe(false);
    expect(again.status).toBe("POSTED");
  });

  it("404 untuk jurnal yang tidak ada", async () => {
    await expectWriteError(
      aiDeleteJournalDraft({ reference: `${PREFIX}tidak-pernah-ada` }),
      404,
    );
  });
});
