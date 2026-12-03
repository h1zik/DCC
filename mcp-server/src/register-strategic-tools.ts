import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

type Deps = {
  dccFetch: (path: string) => Promise<unknown>;
  buildQuery: (params: Record<string, string | number | undefined>) => string;
  asText: (data: unknown) => {
    content: { type: "text"; text: string }[];
  };
  limitSchema: z.ZodOptional<z.ZodNumber>;
  roomNameSchema: z.ZodString;
};

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD")
  .optional();

export function registerStrategicTools(server: McpServer, deps: Deps) {
  const { dccFetch, buildQuery, asText, limitSchema, roomNameSchema } = deps;

  server.tool(
    "get_company_executive_briefing",
    "Snapshot holistik kondisi perusahaan: KPI, overdue, approval, pipeline, stok kritis, outgoing sales, finance pulse, absensi.",
    {},
    async () => asText(await dccFetch("/api/ai/executive/briefing")),
  );

  server.tool(
    "get_sales_outgoing_by_brand",
    "Outgoing PCS per brand per kategori (penjualan, sampling, retur, rusak/expired, tanpa kategori) dalam N hari terakhir. salesPcs = penjualan murni.",
    {
      days: z
        .number()
        .int()
        .min(7)
        .max(365)
        .optional()
        .describe("Default 90 hari"),
    },
    async ({ days }) =>
      asText(
        await dccFetch(
          `/api/ai/commercial/outgoing-by-brand${buildQuery({ days })}`,
        ),
      ),
  );

  server.tool(
    "list_brands",
    "Daftar brand aktif beserta jumlah produk, proyek, dan ruangan.",
    {},
    async () => asText(await dccFetch("/api/ai/brands")),
  );

  server.tool(
    "list_projects_by_pipeline_stage",
    "Daftar proyek brand dengan progress milestone (milestone utama selesai ÷ total). Termasuk milestone aktif dan grouping per tahap saat ini.",
    {},
    async () => asText(await dccFetch("/api/ai/projects/by-stage")),
  );

  server.tool(
    "get_project_detail",
    "Detail proyek: pohon milestone, progress %, milestone aktif, tugas terbuka. Field legacyStageApproval hanya untuk approval CEO enum lama.",
    {
      projectId: z.string().min(1),
    },
    async ({ projectId }) =>
      asText(
        await dccFetch(
          `/api/ai/projects/${encodeURIComponent(projectId)}`,
        ),
      ),
  );

  server.tool(
    "list_stuck_projects",
    "Proyek dengan milestone terhambat (BLOCKED) atau milestone berjalan tanpa update lama (default ≥45 hari).",
    {
      minDaysInStage: z
        .number()
        .int()
        .min(7)
        .max(365)
        .optional()
        .describe("Hari tanpa update milestone berjalan (default 45)"),
    },
    async ({ minDaysInStage }) =>
      asText(
        await dccFetch(
          `/api/ai/projects/stuck${buildQuery({ minDaysInStage })}`,
        ),
      ),
  );

  server.tool(
    "list_products",
    "Katalog SKU dengan stok, min stok, dan health status.",
    {
      limit: z.number().int().min(1).max(100).optional(),
    },
    async ({ limit }) =>
      asText(await dccFetch(`/api/ai/products${buildQuery({ limit })}`)),
  );

  server.tool(
    "list_vendors",
    "Daftar vendor maklon / supplier.",
    { limit: limitSchema },
    async ({ limit }) =>
      asText(await dccFetch(`/api/ai/vendors${buildQuery({ limit })}`)),
  );

  server.tool(
    "get_ap_ar_aging",
    "Piutang & hutang outstanding: overdue, due soon, top items.",
    {},
    async () => asText(await dccFetch("/api/ai/finance/ap-ar-aging")),
  );

  server.tool(
    "get_budget_vs_actual",
    "Budget vs aktual beban per bulan (variance per baris budget).",
    {
      year: z.number().int().optional(),
      month: z.number().int().min(1).max(12).optional(),
    },
    async ({ year, month }) =>
      asText(
        await dccFetch(
          `/api/ai/finance/budget-vs-actual${buildQuery({ year, month })}`,
        ),
      ),
  );

  server.tool(
    "list_finance_cash_accounts",
    "Daftar akun kas/bank di buku besar DCC: kode akun, nama, rekening bank terkait (institusi, nomor tersamar), dan saldo. Panggil ini dulu untuk tahu accountCode mana yang mewakili rekening m-banking tertentu sebelum list_finance_transactions.",
    {},
    async () => asText(await dccFetch("/api/ai/finance/cash-accounts")),
  );

  server.tool(
    "list_finance_accounts",
    "Bagan akun (chart of accounts) DCC yang aktif: kode, nama, tipe (ASSET/LIABILITY/EQUITY/REVENUE/EXPENSE), penanda akun kas/bank, dan penanda akun yang tidak bisa dipakai di draf jurnal. Panggil ini sebelum create_journal_entry untuk memilih accountCode yang benar — jangan menebak kode akun.",
    {},
    async () => asText(await dccFetch("/api/ai/finance/accounts")),
  );

  server.tool(
    "list_finance_transactions",
    "Rincian mutasi finance PER TRANSAKSI (baris jurnal), uang masuk maupun keluar — tool utama untuk rekonsiliasi mutasi m-banking/rekening koran dengan catatan DCC. Tiap baris: tanggal, nomor jurnal, akun, arah (in/out), nominal, memo, referensi, akun lawan, pihak/vendor, penanda transfer antar rekening dan jurnal pembalik. Juga mengembalikan total masuk/keluar serta saldo awal & akhir periode. Hasil dipaginasi: bila pagination.hasMore true, panggil lagi dengan offset = pagination.nextOffset sampai habis sebelum menyimpulkan.",
    {
      from: isoDateSchema.describe(
        "Tanggal awal YYYY-MM-DD (tanggal transaksi). Default: awal bulan berjalan",
      ),
      to: isoDateSchema.describe(
        "Tanggal akhir YYYY-MM-DD, inklusif. Default: akhir bulan berjalan",
      ),
      accountCode: z
        .string()
        .min(1)
        .optional()
        .describe(
          "Kode akun buku besar dari list_finance_cash_accounts. Kosong = semua akun kas/bank. Untuk rekonsiliasi satu rekening, isi kode akunnya",
        ),
      direction: z
        .enum(["in", "out", "all"])
        .optional()
        .describe("in = uang masuk (debit), out = uang keluar (kredit). Default all"),
      amount: z
        .number()
        .positive()
        .optional()
        .describe("Cari nominal persis dalam Rupiah, mis. 1250000"),
      q: z
        .string()
        .min(1)
        .optional()
        .describe("Cari teks di nomor jurnal, referensi, atau memo"),
      includeDrafts: z
        .boolean()
        .optional()
        .describe(
          "true = ikut tampilkan jurnal DRAFT (belum diposting, ditandai status DRAFT). Default false",
        ),
      limit: z
        .number()
        .int()
        .min(1)
        .max(200)
        .optional()
        .describe("Baris per halaman. Default 100, maks 200"),
      offset: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe("Lewati N baris pertama (paginasi). Default 0"),
    },
    async ({ from, to, accountCode, direction, amount, q, includeDrafts, limit, offset }) =>
      asText(
        await dccFetch(
          `/api/ai/finance/transactions${buildQuery({
            from,
            to,
            accountCode,
            direction,
            amount,
            q,
            includeDrafts: includeDrafts ? "true" : undefined,
            limit,
            offset,
          })}`,
        ),
      ),
  );

  server.tool(
    "get_blocked_tasks_summary",
    "Semua tugas berstatus BLOCKED lintas ruangan.",
    { limit: limitSchema },
    async ({ limit }) =>
      asText(
        await dccFetch(`/api/ai/tasks/blocked${buildQuery({ limit })}`),
      ),
  );

  server.tool(
    "get_attendance_weekly_trend",
    "Trend kehadiran 7 hari: check-in, sakit, izin, estimasi absent.",
    {},
    async () => asText(await dccFetch("/api/ai/attendance/weekly-trend")),
  );

  server.tool(
    "list_org_users",
    "Daftar pengguna organisasi (nama, email, role). Untuk jumlah/judul tugas per user pakai get_users_task_overview atau get_user_tasks.",
    {
      limit: z.number().int().min(1).max(80).optional(),
    },
    async ({ limit }) =>
      asText(await dccFetch(`/api/ai/org/users${buildQuery({ limit })}`)),
  );

  server.tool(
    "get_content_plan_status",
    "Status content planning per ruangan brand (copywriting & design).",
    {
      roomNameOrId: z.string().optional().describe("Filter satu ruangan"),
    },
    async ({ roomNameOrId }) =>
      asText(
        await dccFetch(
          `/api/ai/content-plan/status${buildQuery({ roomNameOrId })}`,
        ),
      ),
  );

  server.tool(
    "get_mcp_capabilities",
    "Daftar modul DCC yang bisa diakses dengan role MCP saat ini.",
    {},
    async () => asText(await dccFetch("/api/ai/meta/capabilities")),
  );

  server.tool(
    "get_company_risks",
    "Rollup risiko perusahaan TERURUT severity dalam satu daftar — 'apa yang perlu perhatian sekarang'. Gabungan overdue, tugas blocked, proyek macet, stok kritis, AP/AR overdue, dan approval menua. Tool utama untuk 'apa yang genting', 'ada masalah apa', 'kondisi risiko'.",
    {},
    async () => asText(await dccFetch("/api/ai/risks")),
  );

  server.tool(
    "get_brand_overview",
    "Dossier 360 satu brand: proyek + progress milestone, kesehatan tugas per status, stok SKU brand (kritis/rendah), outgoing sales 90 hari, dan ringkasan content plan. Tool utama untuk 'gimana kondisi brand X', 'overview brand', 'brand X sehat tidak'.",
    {
      brandNameOrId: z
        .string()
        .min(1)
        .describe('Nama atau ID brand, mis. "Dominatus"'),
    },
    async ({ brandNameOrId }) =>
      asText(
        await dccFetch(
          `/api/ai/brands/overview${buildQuery({ brandNameOrId })}`,
        ),
      ),
  );

  server.tool(
    "get_recent_activity",
    "Change feed lintas modul — 'apa yang bergerak' N hari terakhir: tugas dibuat/selesai, milestone selesai/terhambat, dokumen baru, pergerakan stok, jadwal, jurnal finance. Tool utama untuk 'apa yang terjadi belakangan', 'update terbaru', 'aktivitas minggu ini'.",
    {
      days: z
        .number()
        .int()
        .min(1)
        .max(30)
        .optional()
        .describe("Jendela hari ke belakang (default 7, maks 30)"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(80)
        .optional()
        .describe("Maks event dikembalikan (default 40, maks 80)"),
    },
    async ({ days, limit }) =>
      asText(
        await dccFetch(`/api/ai/activity${buildQuery({ days, limit })}`),
      ),
  );
}
