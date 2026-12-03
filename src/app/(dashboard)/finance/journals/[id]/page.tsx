import { CheckCircle2, ScrollText } from "lucide-react";
import { notFound } from "next/navigation";
import { listFinanceAccounts } from "@/actions/finance-accounts";
import {
  listOpenFinanceApBills,
  listOpenFinanceArInvoices,
} from "@/actions/finance-ap-ar";
import {
  getFinanceJournalEntry,
  getFinanceJournalReversals,
} from "@/actions/finance-journals";
import { findPeriodLockForDate } from "@/lib/finance-period-lock";
import { attachmentFileExists } from "@/lib/finance-uploads";
import { prisma } from "@/lib/prisma";
import { FinancePageShell } from "@/components/finance/finance-page-shell";
import {
  JournalEditorClient,
  type JournalEditorLine,
} from "./journal-editor-client";

export default async function FinanceJournalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [entry, accounts, brands, vendors, openBills, openInvoices] =
    await Promise.all([
      getFinanceJournalEntry(id),
      listFinanceAccounts(),
      prisma.brand.findMany({ orderBy: { name: "asc" } }),
      prisma.vendor.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      listOpenFinanceApBills(),
      listOpenFinanceArInvoices(),
    ]);

  if (!entry) notFound();

  const [reversalInfo, periodLock] = await Promise.all([
    getFinanceJournalReversals(entry.id),
    findPeriodLockForDate(entry.entryDate),
  ]);

  // Tandai lampiran yang barisnya ada di DB tetapi filenya sudah tidak ada di
  // disk (mis. tersimpan di filesystem sementara sebelum pindah ke volume),
  // agar pengguna tahu mana yang perlu di-upload ulang.
  const missingFileIds = new Set<string>();
  await Promise.all(
    entry.lines.flatMap((l) =>
      l.attachments.map(async (a) => {
        if (!(await attachmentFileExists(a.url))) missingFileIds.add(a.id);
      }),
    ),
  );

  const lines: JournalEditorLine[] = entry.lines.map((l) => ({
    id: l.id,
    accountId: l.accountId,
    debitBase: l.debitBase.toString(),
    creditBase: l.creditBase.toString(),
    memo: l.memo,
    brandId: l.brandId,
    account: {
      code: l.account.code,
      name: l.account.name,
      isApControl: l.account.isApControl,
      isArControl: l.account.isArControl,
    },
    brand: l.brand ? { id: l.brand.id, name: l.brand.name } : null,
    attachments: l.attachments.map((a) => ({
      id: a.id,
      fileName: a.fileName,
      mimeType: a.mimeType,
      size: a.size,
      uploadedAtIso: a.uploadedAt.toISOString(),
      fileMissing: missingFileIds.has(a.id),
    })),
    link: l.link
      ? {
          mode: l.link.mode,
          vendorId: l.link.vendorId,
          partyName: l.link.partyName,
          partyEmail: l.link.partyEmail,
          docNumber: l.link.docNumber,
          docDateIso: l.link.docDate?.toISOString() ?? null,
          dueDateIso: l.link.dueDate?.toISOString() ?? null,
          billId: l.link.billId,
          invoiceId: l.link.invoiceId,
          createdBillId: l.link.createdBillId,
          createdInvoiceId: l.link.createdInvoiceId,
        }
      : null,
  }));

  const isPosted = entry.status === "POSTED";
  const poster = entry.postedBy?.name ?? entry.postedBy?.email ?? null;
  const creator = entry.createdBy?.name ?? entry.createdBy?.email ?? null;
  const postedAtLabel = entry.postedAt
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(entry.postedAt)
    : null;

  return (
    <FinancePageShell
      icon={<ScrollText className="size-5" />}
      breadcrumbs={[
        { label: "Keuangan", href: "/finance" },
        { label: "Jurnal", href: "/finance/journals" },
        { label: entry.entryNumber ?? "Draf" },
      ]}
      title={
        isPosted ? `Jurnal ${entry.entryNumber ?? ""}`.trim() : "Draf jurnal"
      }
      description={
        isPosted ? (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <CheckCircle2
              className="size-3.5 text-emerald-600 dark:text-emerald-400"
              aria-hidden
            />
            Diposting
            {postedAtLabel ? ` ${postedAtLabel} WIB` : ""}
            {poster ? ` oleh ${poster}` : ""}
          </span>
        ) : (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" aria-hidden />
            {entry.externalRef
              ? `Draf dibuat oleh ${creator ?? "Claude (MCP)"}. Periksa akun dan nominalnya, lalu posting.`
              : `Draf${creator ? ` oleh ${creator}` : ""}. Isi baris sampai debit dan kredit seimbang, lalu posting.`}
          </span>
        )
      }
    >
      <JournalEditorClient
        entryId={entry.id}
        status={entry.status}
        entryNumber={entry.entryNumber}
        entryDateIso={entry.entryDate.toISOString()}
        reference={entry.reference}
        memo={entry.memo}
        lines={lines}
        accounts={accounts.map((a) => ({
          id: a.id,
          code: a.code,
          name: a.name,
          isApControl: a.isApControl,
          isArControl: a.isArControl,
        }))}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        vendors={vendors}
        openBills={openBills}
        openInvoices={openInvoices}
        reversesEntry={reversalInfo?.reversesEntry ?? null}
        reversedBy={
          reversalInfo?.reversedBy.length
            ? {
                id: reversalInfo.reversedBy[0].id,
                entryNumber: reversalInfo.reversedBy[0].entryNumber,
              }
            : null
        }
        periodLockedReason={
          periodLock
            ? `Periode ${String(periodLock.month).padStart(2, "0")}-${periodLock.year} terkunci oleh ${periodLock.lockedBy?.name ?? periodLock.lockedBy?.email ?? "Finance"}.`
            : null
        }
      />
    </FinancePageShell>
  );
}
