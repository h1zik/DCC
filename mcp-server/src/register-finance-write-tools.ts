import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

type Deps = {
  /** POST JSON ke DCC memakai token TULIS finance (bukan token baca). */
  dccWrite: (path: string, body: unknown) => Promise<unknown>;
  asText: (data: unknown) => {
    content: { type: "text"; text: string }[];
  };
};

/**
 * Satu-satunya tool TULIS di MCP DCC: draf jurnal finance.
 *
 * Hanya didaftarkan bila `DCC_AI_FINANCE_WRITE_TOKEN` diset dan endpoint MCP
 * terlindungi — bearer `MCP_HTTP_AUTH_TOKEN` atau `MCP_HTTP_PATH` rahasia
 * (lihat `financeWriteStatus` di `index.ts`). Tidak ada tool posting
 * maupun pembalik: jurnal dari sini selalu DRAFT dan baru masuk laporan
 * setelah diperiksa & diposting tim Finance di aplikasi DCC.
 */
export function registerFinanceWriteTools(server: McpServer, deps: Deps) {
  const { dccWrite, asText } = deps;

  const amountSchema = z
    .number()
    .nonnegative()
    .optional()
    .describe("Nominal Rupiah tanpa pemisah ribuan, maks 2 desimal, mis. 1250000");

  server.tool(
    "create_journal_entry",
    "Buat jurnal umum di DCC sebagai DRAFT (tidak pernah langsung diposting). Draf muncul di menu Keuangan > Jurnal dengan pembuat \"Claude (MCP)\" dan BELUM masuk laporan sampai tim Finance memeriksa lalu mempostingnya di DCC. " +
      "Sebelum memanggil: ambil kode akun dari list_finance_accounts (jangan menebak kode), dan pastikan pengguna sudah menyetujui rancangan jurnalnya (tanggal, akun, nominal). " +
      "Aturan: minimal 2 baris; tiap baris diisi debit ATAU kredit (bukan keduanya); total debit harus sama dengan total kredit; hanya Rupiah. " +
      "Akun hutang/piutang usaha (usableInJournalDraft=false) dan tanggal di periode yang sudah tutup buku akan ditolak. " +
      "`reference` adalah kunci anti-dobel: memanggil ulang dengan reference yang sama TIDAK membuat jurnal kedua — hasilnya created=false berisi jurnal yang sudah tersimpan. Jadi aman diulang bila koneksi gagal, tetapi dua transaksi berbeda wajib memakai reference berbeda. " +
      "Sampaikan ke pengguna path/url draf dari hasil tool supaya mereka bisa memeriksa dan mempostingnya.",
    {
      entryDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD")
        .describe("Tanggal transaksi YYYY-MM-DD (tanggal kejadian, bukan tanggal input)"),
      reference: z
        .string()
        .min(3)
        .max(120)
        .describe(
          "Nomor bukti / kode unik transaksi, mis. nomor invoice, kode mutasi bank, atau \"BCA-2026-12-03-001\". Unik per jurnal; dipakai mencegah input dobel",
        ),
      memo: z
        .string()
        .max(2000)
        .optional()
        .describe("Keterangan jurnal yang menjelaskan transaksinya"),
      lines: z
        .array(
          z.object({
            accountCode: z
              .string()
              .min(1)
              .describe("Kode akun buku besar dari list_finance_accounts"),
            debit: amountSchema,
            credit: amountSchema,
            memo: z
              .string()
              .max(500)
              .optional()
              .describe("Keterangan khusus baris ini (opsional)"),
            brand: z
              .string()
              .max(120)
              .optional()
              .describe(
                "Nama brand persis seperti di list_brands, bila baris ini milik satu brand (opsional)",
              ),
          }),
        )
        .min(2)
        .max(100)
        .describe("Baris jurnal. Total debit harus sama dengan total kredit"),
    },
    {
      title: "Buat draf jurnal finance",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    async ({ entryDate, reference, memo, lines }) =>
      asText(
        await dccWrite("/api/ai/finance/journals", {
          entryDate,
          reference,
          memo,
          lines,
        }),
      ),
  );

  server.tool(
    "delete_journal_draft",
    "Hapus permanen satu DRAFT jurnal yang sebelumnya dibuat lewat create_journal_entry — untuk membatalkan draf yang salah sebelum diposting. " +
      "Hanya draf buatan Claude (MCP) yang bisa dihapus: jurnal buatan tim dan jurnal yang sudah diposting selalu ditolak (koreksi jurnal terposting dilakukan tim Finance di DCC lewat jurnal pembalik). " +
      "Isi tepat satu dari entryId atau reference. Panggil hanya atas permintaan pengguna; untuk memperbaiki draf, hapus lalu buat lagi dengan reference yang sama.",
    {
      entryId: z
        .string()
        .min(1)
        .optional()
        .describe("entryId dari hasil create_journal_entry"),
      reference: z
        .string()
        .min(1)
        .max(120)
        .optional()
        .describe("reference yang dipakai saat membuat draf"),
    },
    {
      title: "Hapus draf jurnal finance",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
    async ({ entryId, reference }) =>
      asText(
        await dccWrite("/api/ai/finance/journals/delete", {
          entryId,
          reference,
        }),
      ),
  );
}
