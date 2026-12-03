import { FinanceJournalStatus, Prisma } from "@prisma/client";
import {
  jakartaCurrentMonthRange,
  jakartaTodayUtcDate,
  utcEndOfDay,
  utcMonthStart,
} from "@/lib/finance-dates";
import { signedBalanceForAccount } from "@/lib/finance-money";
import { prisma } from "@/lib/prisma";
import type { AiApiRole } from "./auth";
import { canViewFinanceSummary } from "./auth";
import { mapTransactionRow, toIsoDate } from "./finance-transaction-rows";

/**
 * Rincian finance per transaksi (read-only) untuk MCP — dipakai rekonsiliasi
 * mutasi m-banking vs jurnal DCC. Hanya SELECT; tidak menulis apa pun.
 */

function accessDenied(message: string) {
  return { accessible: false as const, message, data: null };
}

const ZERO = new Prisma.Decimal(0);

function num(d: Prisma.Decimal | null | undefined): number {
  return Number((d ?? ZERO).toString());
}

/* -------------------------------------------------------------------------- */
/* Akun kas & bank                                                            */
/* -------------------------------------------------------------------------- */

export async function aiListFinanceCashAccounts(role: AiApiRole) {
  if (!canViewFinanceSummary(role)) {
    return accessDenied("Akses rincian finance tidak tersedia untuk peran ini.");
  }

  const accounts = await prisma.financeLedgerAccount.findMany({
    where: { tracksCashflow: true },
    orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      isActive: true,
      bankAccounts: {
        select: { name: true, institution: true, accountMask: true },
        orderBy: { name: "asc" },
      },
    },
  });

  const sums = await prisma.financeJournalLine.groupBy({
    by: ["accountId"],
    where: {
      accountId: { in: accounts.map((a) => a.id) },
      entry: { status: FinanceJournalStatus.POSTED },
    },
    _sum: { debitBase: true, creditBase: true },
  });
  const balanceById = new Map(
    sums.map((s) => [
      s.accountId,
      (s._sum.debitBase ?? ZERO).minus(s._sum.creditBase ?? ZERO),
    ]),
  );

  let total = ZERO;
  const rows = accounts.map((a) => {
    const balance = balanceById.get(a.id) ?? ZERO;
    total = total.plus(balance);
    return {
      code: a.code,
      name: a.name,
      ...(a.isActive ? {} : { isActive: false }),
      balance: num(balance),
      bankAccounts: a.bankAccounts.map((b) => ({
        name: b.name,
        ...(b.institution ? { institution: b.institution } : {}),
        ...(b.accountMask ? { accountMask: b.accountMask } : {}),
      })),
    };
  });

  return {
    accessible: true as const,
    currency: "IDR",
    count: rows.length,
    totalBalance: num(total),
    accounts: rows,
    note:
      "balance = debit − kredit seluruh jurnal POSTED pada akun itu. " +
      "Pakai `code` sebagai accountCode di list_finance_transactions.",
  };
}

/* -------------------------------------------------------------------------- */
/* Bagan akun (COA)                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Daftar akun buku besar aktif — sumber `accountCode` untuk tool
 * `create_journal_entry`. Tanpa saldo: untuk saldo kas/bank pakai
 * `aiListFinanceCashAccounts`.
 */
export async function aiListFinanceAccounts(role: AiApiRole) {
  if (!canViewFinanceSummary(role)) {
    return accessDenied("Akses rincian finance tidak tersedia untuk peran ini.");
  }

  const accounts = await prisma.financeLedgerAccount.findMany({
    where: { isActive: true },
    orderBy: [{ code: "asc" }],
    select: {
      code: true,
      name: true,
      type: true,
      tracksCashflow: true,
      isApControl: true,
      isArControl: true,
    },
  });

  return {
    accessible: true as const,
    count: accounts.length,
    accounts: accounts.map((a) => ({
      code: a.code,
      name: a.name,
      type: a.type,
      ...(a.tracksCashflow ? { isCashOrBank: true } : {}),
      // Akun kontrol hutang/piutang butuh data tagihan → ditolak jalur tulis MCP.
      ...(a.isApControl || a.isArControl ? { usableInJournalDraft: false } : {}),
    })),
    note:
      "Pakai `code` sebagai accountCode di create_journal_entry. Saldo normal: ASSET & EXPENSE " +
      "bertambah di debit; LIABILITY, EQUITY & REVENUE bertambah di kredit. Akun dengan " +
      "usableInJournalDraft=false (hutang/piutang usaha) hanya bisa diinput tim Finance di DCC.",
  };
}

/* -------------------------------------------------------------------------- */
/* Mutasi per transaksi                                                       */
/* -------------------------------------------------------------------------- */

export type AiFinanceTransactionsParams = {
  /** UTC-midnight (lihat `parseIsoDateParam`). Default: awal bulan berjalan. */
  from?: Date;
  /** UTC-midnight, inklusif. Default: akhir bulan berjalan. */
  to?: Date;
  /** Kode akun buku besar. Kosong = semua akun kas/bank. */
  accountCode?: string;
  direction?: "in" | "out" | "all";
  /** Nominal persis (IDR). */
  amount?: Prisma.Decimal;
  q?: string;
  includeDrafts?: boolean;
  limit: number;
  offset: number;
};

export async function aiListFinanceTransactions(
  role: AiApiRole,
  params: AiFinanceTransactionsParams,
) {
  if (!canViewFinanceSummary(role)) {
    return accessDenied("Akses rincian finance tidak tersedia untuk peran ini.");
  }

  // Default: bulan berjalan. Hanya `from` → sampai hari ini; hanya `to` → dari
  // awal bulan `to`.
  const monthRange = jakartaCurrentMonthRange();
  const today = jakartaTodayUtcDate();
  const from =
    params.from ??
    (params.to
      ? utcMonthStart(params.to.getUTCFullYear(), params.to.getUTCMonth() + 1)
      : monthRange.from);
  const to =
    params.to ??
    (params.from
      ? params.from.getTime() > today.getTime()
        ? params.from
        : today
      : monthRange.to);
  const toEnd = utcEndOfDay(to);
  if (from.getTime() > toEnd.getTime()) {
    return { error: "Rentang tanggal tidak valid: `from` setelah `to`." };
  }

  const accountCode = params.accountCode?.trim() || undefined;
  const account = accountCode
    ? await prisma.financeLedgerAccount.findUnique({
        where: { code: accountCode },
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          tracksCashflow: true,
        },
      })
    : null;
  if (accountCode && !account) {
    return {
      error: `Akun dengan kode "${accountCode}" tidak ditemukan. Lihat kode akun kas/bank lewat list_finance_cash_accounts.`,
    };
  }

  const direction = params.direction ?? "all";
  const includeDrafts = params.includeDrafts === true;
  const q = params.q?.trim() || undefined;

  const accountWhere: Prisma.FinanceJournalLineWhereInput = account
    ? { accountId: account.id }
    : { account: { tracksCashflow: true } };
  const postedInRange: Prisma.FinanceJournalLineWhereInput = {
    ...accountWhere,
    entry: {
      status: FinanceJournalStatus.POSTED,
      entryDate: { gte: from, lte: toEnd },
    },
  };

  const filters: Prisma.FinanceJournalLineWhereInput[] = [
    {
      ...accountWhere,
      entry: {
        ...(includeDrafts ? {} : { status: FinanceJournalStatus.POSTED }),
        entryDate: { gte: from, lte: toEnd },
      },
    },
  ];
  if (direction === "in") filters.push({ debitBase: { gt: 0 } });
  if (direction === "out") filters.push({ creditBase: { gt: 0 } });
  if (params.amount) {
    filters.push({
      OR: [{ debitBase: params.amount }, { creditBase: params.amount }],
    });
  }
  if (q) {
    const contains = { contains: q, mode: "insensitive" as const };
    filters.push({
      OR: [
        { memo: contains },
        { entry: { memo: contains } },
        { entry: { reference: contains } },
        { entry: { entryNumber: contains } },
      ],
    });
  }
  const where: Prisma.FinanceJournalLineWhereInput = { AND: filters };

  const sumSelect = { debitBase: true, creditBase: true } as const;
  const [lines, filtered, draftCount, opening, movement] = await Promise.all([
    prisma.financeJournalLine.findMany({
      where,
      // Urutan total & stabil (id sebagai penentu akhir) agar paginasi offset
      // tidak mengulang/melewatkan baris.
      orderBy: [
        { entry: { entryDate: "asc" } },
        { entry: { entryNumber: "asc" } },
        { entryId: "asc" },
        { id: "asc" },
      ],
      skip: params.offset,
      take: params.limit,
      select: {
        id: true,
        memo: true,
        debitBase: true,
        creditBase: true,
        currencyCode: true,
        amountForeign: true,
        account: { select: { code: true, name: true, tracksCashflow: true } },
        brand: { select: { name: true } },
        _count: { select: { attachments: true, bankMatches: true } },
        entry: {
          select: {
            entryDate: true,
            entryNumber: true,
            reference: true,
            memo: true,
            status: true,
            createdBy: { select: { name: true, email: true } },
            reversesEntry: { select: { entryNumber: true } },
            reversedBy: { select: { entryNumber: true } },
            apPayments: {
              select: {
                bill: { select: { vendorName: true, billNumber: true } },
              },
            },
            arPayments: {
              select: {
                invoice: {
                  select: { customerName: true, invoiceNumber: true },
                },
              },
            },
            spendPayouts: { select: { title: true } },
            lines: {
              select: {
                id: true,
                debitBase: true,
                creditBase: true,
                account: {
                  select: { code: true, name: true, tracksCashflow: true },
                },
                link: {
                  select: {
                    partyName: true,
                    docNumber: true,
                    vendor: { select: { name: true } },
                    bill: { select: { vendorName: true, billNumber: true } },
                    invoice: {
                      select: { customerName: true, invoiceNumber: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.financeJournalLine.aggregate({
      where,
      _sum: sumSelect,
      _count: { _all: true },
    }),
    includeDrafts
      ? prisma.financeJournalLine.count({
          where: {
            AND: [...filters, { entry: { status: FinanceJournalStatus.DRAFT } }],
          },
        })
      : Promise.resolve(0),
    // Saldo: hanya jurnal POSTED dan TANPA filter direction/amount/q, supaya
    // sebanding dengan saldo rekening koran.
    prisma.financeJournalLine.aggregate({
      where: {
        ...accountWhere,
        entry: {
          status: FinanceJournalStatus.POSTED,
          entryDate: { lt: from },
        },
      },
      _sum: sumSelect,
    }),
    prisma.financeJournalLine.aggregate({
      where: postedInRange,
      _sum: sumSelect,
    }),
  ]);

  // Satu akun → tanda mengikuti sifat akun; gabungan kas/bank (aset) → debit − kredit.
  const signed = (sum: {
    debitBase: Prisma.Decimal | null;
    creditBase: Prisma.Decimal | null;
  }) => {
    const debit = sum.debitBase ?? ZERO;
    const credit = sum.creditBase ?? ZERO;
    return account
      ? signedBalanceForAccount(account.type, debit, credit)
      : debit.minus(credit);
  };
  const openingBalance = signed(opening._sum);
  const closingBalance = openingBalance.plus(signed(movement._sum));

  const totalIn = filtered._sum.debitBase ?? ZERO;
  const totalOut = filtered._sum.creditBase ?? ZERO;
  const total = filtered._count._all;
  const returned = lines.length;
  const hasMore = params.offset + returned < total;

  return {
    accessible: true as const,
    currency: "IDR",
    period: { from: toIsoDate(from), to: toIsoDate(to) },
    filter: {
      account: account
        ? `${account.code} ${account.name}`
        : "semua akun kas/bank",
      direction,
      ...(params.amount ? { amount: num(params.amount) } : {}),
      ...(q ? { q } : {}),
      includeDrafts,
    },
    summary: {
      count: total,
      totalIn: num(totalIn),
      totalOut: num(totalOut),
      net: num(totalIn.minus(totalOut)),
      ...(includeDrafts ? { draftCount } : {}),
      openingBalance: num(openingBalance),
      closingBalance: num(closingBalance),
    },
    pagination: {
      limit: params.limit,
      offset: params.offset,
      returned,
      total,
      hasMore,
      nextOffset: hasMore ? params.offset + returned : null,
    },
    transactions: lines.map(mapTransactionRow),
    note:
      "Satu baris = satu baris jurnal pada akun yang difilter; direction in = debit (uang masuk), out = kredit (uang keluar). " +
      "summary.count/totalIn/totalOut/net mencakup SEMUA baris yang cocok dengan filter (bukan hanya halaman ini). " +
      "openingBalance/closingBalance hanya dari jurnal POSTED dan mengabaikan filter direction/amount/q. " +
      "Kas masuk/keluar di get_finance_summary dihitung neto per jurnal dan tidak menghitung transfer antar kas/bank, " +
      "jadi bisa berbeda dari totalIn/totalOut di sini; baris transfer ditandai isInternalTransfer. " +
      "Jurnal yang dibatalkan tetap muncul bersama jurnal pembaliknya (reversedByEntryNumber / reversesEntryNumber) dan saling menghapus.",
  };
}
