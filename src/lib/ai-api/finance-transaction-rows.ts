import type { FinanceJournalStatus, Prisma } from "@prisma/client";

/**
 * Pembentuk baris "mutasi per transaksi" untuk endpoint AI finance — fungsi
 * murni (tanpa Prisma client) supaya bisa diuji tanpa DB.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parse `YYYY-MM-DD` ke UTC-midnight — konvensi `entryDate` (lihat
 * `finance-dates.ts`). Mengembalikan `null` untuk format salah ATAU tanggal
 * mustahil (mis. 2026-02-30, yang oleh `Date` digeser diam-diam ke Maret).
 */
export function parseIsoDateParam(raw: string | null | undefined): Date | null {
  if (!raw || !ISO_DATE.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10) === raw ? d : null;
}

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

type LinkInput = {
  partyName: string | null;
  docNumber: string | null;
  vendor: { name: string } | null;
  bill: { vendorName: string; billNumber: string | null } | null;
  invoice: { customerName: string; invoiceNumber: string | null } | null;
};

export type TransactionLineInput = {
  id: string;
  memo: string | null;
  debitBase: Prisma.Decimal;
  creditBase: Prisma.Decimal;
  currencyCode: string;
  amountForeign: Prisma.Decimal | null;
  account: { code: string; name: string; tracksCashflow: boolean };
  brand: { name: string } | null;
  _count: { attachments: number; bankMatches: number };
  entry: {
    entryDate: Date;
    entryNumber: string | null;
    reference: string | null;
    memo: string | null;
    status: FinanceJournalStatus;
    createdBy: { name: string | null; email: string | null };
    reversesEntry: { entryNumber: string | null } | null;
    reversedBy: { entryNumber: string | null }[];
    apPayments: { bill: { vendorName: string; billNumber: string | null } }[];
    arPayments: {
      invoice: { customerName: string; invoiceNumber: string | null };
    }[];
    spendPayouts: { title: string }[];
    lines: {
      id: string;
      debitBase: Prisma.Decimal;
      creditBase: Prisma.Decimal;
      account: { code: string; name: string; tracksCashflow: boolean };
      link: LinkInput | null;
    }[];
  };
};

export type TransactionRow = {
  date: string;
  entryNumber?: string;
  /** Hanya muncul bila jurnal masih DRAFT (belum diposting). */
  status?: "DRAFT";
  account: string;
  /** `in` = debit (uang masuk ke akun kas/bank), `out` = kredit (uang keluar). */
  direction: "in" | "out";
  amount: number;
  memo?: string;
  reference?: string;
  counterAccounts?: string[];
  party?: string;
  docNumber?: string;
  spendRequest?: string;
  brand?: string;
  createdBy?: string;
  foreign?: { currencyCode: string; amount: number };
  isInternalTransfer?: true;
  reversesEntryNumber?: string;
  reversedByEntryNumber?: string;
  attachmentCount?: number;
  matchedToBankStatement?: true;
};

const MAX_COUNTER_ACCOUNTS = 6;

function num(d: Prisma.Decimal): number {
  return Number(d.toString());
}

function clean(s: string | null | undefined): string | undefined {
  const t = s?.trim();
  return t ? t : undefined;
}

function unique(values: (string | undefined)[]): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

/** Buang field `undefined` supaya JSON hasil tool tetap ringkas. */
function compact<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as T;
}

export function mapTransactionRow(line: TransactionLineInput): TransactionRow {
  const { entry } = line;
  const isIn = line.debitBase.gt(0);
  const amount = isIn ? line.debitBase : line.creditBase;
  const siblings = entry.lines.filter((l) => l.id !== line.id);

  const counterAll = unique(
    siblings.map((l) => `${l.account.code} ${l.account.name}`),
  );
  const counterAccounts =
    counterAll.length > MAX_COUNTER_ACCOUNTS
      ? [
          ...counterAll.slice(0, MAX_COUNTER_ACCOUNTS),
          `+${counterAll.length - MAX_COUNTER_ACCOUNTS} akun lain`,
        ]
      : counterAll;

  // Transfer antar kas/bank: baris lawan (sisi berlawanan) ada di akun kas/bank lain.
  const isInternalTransfer =
    line.account.tracksCashflow &&
    siblings.some(
      (l) =>
        l.account.tracksCashflow &&
        l.account.code !== line.account.code &&
        (isIn ? l.creditBase.gt(0) : l.debitBase.gt(0)),
    );

  // Pihak lawan & nomor dokumen tidak tersimpan di baris kas — kumpulkan dari
  // link AP/AR di baris mana pun pada jurnal ini dan dari pembayaran AP/AR.
  const links = entry.lines
    .map((l) => l.link)
    .filter((l): l is LinkInput => l !== null);
  const parties = unique([
    ...links.map(
      (l) =>
        clean(l.partyName) ??
        clean(l.vendor?.name) ??
        clean(l.bill?.vendorName) ??
        clean(l.invoice?.customerName),
    ),
    ...entry.apPayments.map((p) => clean(p.bill.vendorName)),
    ...entry.arPayments.map((p) => clean(p.invoice.customerName)),
  ]);
  const docNumbers = unique([
    ...links.map(
      (l) =>
        clean(l.docNumber) ??
        clean(l.bill?.billNumber) ??
        clean(l.invoice?.invoiceNumber),
    ),
    ...entry.apPayments.map((p) => clean(p.bill.billNumber)),
    ...entry.arPayments.map((p) => clean(p.invoice.invoiceNumber)),
  ]);

  const lineMemo = clean(line.memo);
  const entryMemo = clean(entry.memo);
  const memo =
    lineMemo && entryMemo && lineMemo !== entryMemo
      ? `${entryMemo} — ${lineMemo}`
      : (lineMemo ?? entryMemo);

  const hasForeign =
    line.currencyCode !== "IDR" && line.amountForeign !== null;

  return compact<TransactionRow>({
    date: toIsoDate(entry.entryDate),
    entryNumber: clean(entry.entryNumber),
    status: entry.status === "DRAFT" ? "DRAFT" : undefined,
    account: `${line.account.code} ${line.account.name}`,
    direction: isIn ? "in" : "out",
    amount: num(amount),
    memo,
    reference: clean(entry.reference),
    counterAccounts: counterAccounts.length ? counterAccounts : undefined,
    party: parties.length ? parties.join("; ") : undefined,
    docNumber: docNumbers.length ? docNumbers.join("; ") : undefined,
    spendRequest: clean(entry.spendPayouts[0]?.title),
    brand: clean(line.brand?.name),
    createdBy: clean(entry.createdBy.name) ?? clean(entry.createdBy.email),
    foreign: hasForeign
      ? { currencyCode: line.currencyCode, amount: num(line.amountForeign!) }
      : undefined,
    isInternalTransfer: isInternalTransfer ? true : undefined,
    reversesEntryNumber: clean(entry.reversesEntry?.entryNumber),
    reversedByEntryNumber: clean(entry.reversedBy[0]?.entryNumber),
    attachmentCount: line._count.attachments || undefined,
    matchedToBankStatement: line._count.bankMatches > 0 ? true : undefined,
  });
}
