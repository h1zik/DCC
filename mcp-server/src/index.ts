/**

 * MCP server untuk Odysseus/Claude -> DCC Railway. Read-only, kecuali tool
 * draf jurnal finance yang hanya aktif bila DCC_AI_FINANCE_WRITE_TOKEN diset.

 * Transport: Streamable HTTP (dengan manajemen sesi).

 *

 * Setup VPS:

 *   1. cd mcp-server && npm install && npm run build

 *   2. Set env:

 *        DCC_AI_API_URL=https://<domain-railway-anda>

 *        DCC_AI_READ_API_TOKEN=<sama dengan AI_READ_API_TOKEN di Railway>

 *        DCC_AI_ROLE=CEO

 *        MCP_TOOLSET=full              # full (default) atau research

 *        # opsional (HTTP transport):

 *        MCP_HTTP_PORT=3000            # default 3000

 *        MCP_HTTP_HOST=0.0.0.0         # default 0.0.0.0

 *        MCP_HTTP_PATH=/mcp            # default /mcp

 *        MCP_HTTP_AUTH_TOKEN=<rahasia> # jika diset, klien wajib kirim "Authorization: Bearer <rahasia>"

 *        # opsional (tool tulis draf jurnal: create_journal_entry, delete_journal_draft):

 *        DCC_AI_FINANCE_WRITE_TOKEN=<sama dengan AI_FINANCE_WRITE_TOKEN di Railway>

 *        #   hanya berlaku di toolset full DAN bila endpoint terlindungi:

 *        #   MCP_HTTP_AUTH_TOKEN diset, atau MCP_HTTP_PATH rahasia (>= 24 karakter)

 *   3. Jalankan: npm start (server listen di http://<host>:<port><path>)

 *   4. Di klien MCP (Odysseus / lainnya), daftarkan sebagai server tipe

 *      "streamable-http" / "http" dengan URL: http://<host>:<port>/mcp

 *      dan header Authorization jika MCP_HTTP_AUTH_TOKEN diset.

 */



import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { randomUUID, timingSafeEqual } from "node:crypto";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

import { z } from "zod";



const DCC_AI_API_URL = (process.env.DCC_AI_API_URL ?? "").replace(/\/$/, "");

const DCC_AI_READ_API_TOKEN = process.env.DCC_AI_READ_API_TOKEN ?? "";

const DCC_AI_ROLE = (process.env.DCC_AI_ROLE ?? "CEO").toUpperCase();

/** Token TULIS finance — kosong = tool tulis tidak didaftarkan sama sekali. */
const DCC_AI_FINANCE_WRITE_TOKEN = (
  process.env.DCC_AI_FINANCE_WRITE_TOKEN ?? ""
).trim();

type McpToolset = "full" | "research";

function resolveToolset(): McpToolset {
  const value = (process.env.MCP_TOOLSET ?? "full").trim().toLowerCase();
  if (value === "full" || value === "research") return value;
  throw new Error("MCP_TOOLSET harus bernilai 'full' atau 'research'.");
}

const MCP_TOOLSET = resolveToolset();



function requireConfig() {

  if (!DCC_AI_API_URL) {

    throw new Error("DCC_AI_API_URL belum diset.");

  }

  if (!DCC_AI_READ_API_TOKEN) {

    throw new Error("DCC_AI_READ_API_TOKEN belum diset.");

  }

}



async function dccFetch(path: string): Promise<unknown> {

  const headers: Record<string, string> = {

    Authorization: `Bearer ${DCC_AI_READ_API_TOKEN}`,

    Accept: "application/json",

  };

  // Profil Research memakai role yang terikat pada AI_RESEARCH_API_TOKEN di
  // server DCC. Jangan kirim header role yang dapat membingungkan audit log.
  if (MCP_TOOLSET === "full") headers["x-dcc-role"] = DCC_AI_ROLE;

  const res = await fetch(`${DCC_AI_API_URL}${path}`, {

    headers,

  });



  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {

    const err =

      typeof body.error === "string" ? body.error : `HTTP ${res.status}`;

    throw new Error(`DCC API error: ${err}`);

  }

  return body;

}



/** Panjang minimum path rahasia (tanpa "/" di depan) agar dianggap pengaman. */
const SECRET_PATH_MIN_LENGTH = 24;

/**
 * Endpoint MCP ini terlindungi bila salah satu terpenuhi:
 *  - `MCP_HTTP_AUTH_TOKEN` diset (klien wajib kirim bearer); atau
 *  - `MCP_HTTP_PATH` berupa path rahasia: bukan default `/mcp` dan cukup
 *    panjang untuk tidak bisa ditebak. Inilah pengaman connector claude.ai,
 *    yang tidak bisa mengirim header bearer statis.
 */
function isEndpointProtected(): boolean {
  if ((process.env.MCP_HTTP_AUTH_TOKEN ?? "").trim()) return true;
  const path = (process.env.MCP_HTTP_PATH ?? "").trim();
  return (
    path !== "/mcp" &&
    path.replace(/^\/+/, "").length >= SECRET_PATH_MIN_LENGTH
  );
}

/**
 * Tool tulis jurnal hanya aktif bila KEDUANYA terpenuhi:
 *  - `DCC_AI_FINANCE_WRITE_TOKEN` diset (token tulis terpisah dari token baca);
 *  - endpoint MCP ini terlindungi (lihat `isEndpointProtected`).
 * Syarat kedua menutup celah fail-open: di endpoint terbuka (path default,
 * tanpa bearer) siapa pun yang tahu domainnya bisa memanggil tool — bisa
 * diterima untuk baca, tidak untuk tulis.
 */
function financeWriteStatus(): { enabled: boolean; reason: string } {
  if (MCP_TOOLSET !== "full") {
    return { enabled: false, reason: "toolset bukan full" };
  }
  if (!DCC_AI_FINANCE_WRITE_TOKEN) {
    return { enabled: false, reason: "DCC_AI_FINANCE_WRITE_TOKEN belum diset" };
  }
  if (!isEndpointProtected()) {
    return {
      enabled: false,
      reason:
        "DCC_AI_FINANCE_WRITE_TOKEN diset tetapi endpoint MCP tidak terlindungi " +
        `(set MCP_HTTP_AUTH_TOKEN, atau MCP_HTTP_PATH rahasia minimal ${SECRET_PATH_MIN_LENGTH} karakter) — tool tulis DIMATIKAN`,
    };
  }
  return { enabled: true, reason: "aktif" };
}

/** POST JSON ke jalur tulis DCC. Selalu memakai token tulis, bukan token baca. */
async function dccWrite(path: string, payload: unknown): Promise<unknown> {
  const res = await fetch(`${DCC_AI_API_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${DCC_AI_FINANCE_WRITE_TOKEN}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload ?? {}),
  });

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err =
      typeof body.error === "string" ? body.error : `HTTP ${res.status}`;
    throw new Error(`DCC API error: ${err}`);
  }
  return body;
}



function buildQuery(params: Record<string, string | number | boolean | undefined>) {

  const q = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {

    if (value === undefined || value === "") continue;

    q.set(key, String(value));

  }

  const s = q.toString();

  return s ? `?${s}` : "";

}



function asText(data: unknown) {

  return {

    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],

  };

}



const limitSchema = z

  .number()

  .int()

  .min(1)

  .max(50)

  .optional()

  .describe("Jumlah maksimal baris");



const roomNameSchema = z

  .string()

  .min(1)

  .describe('Nama atau ID ruangan, mis. "Room Archipelago"');



async function buildServer(): Promise<McpServer> {

  const server = new McpServer({

    name:

      MCP_TOOLSET === "research"

        ? "dcc-research-team"

        : "dcc-read-api",

    version: "3.4.0",

  });



  if (MCP_TOOLSET === "research") {

    const { registerResearchTools } = await import(

      "./register-research-tools.js"

    );

    registerResearchTools(server, {

      dccFetch,

      buildQuery,

      asText,

      limitSchema,

    });

    return server;

  }



  server.tool(

    "get_kpi_overview",

    "Ringkasan KPI operasional Dominatus Control Center: tugas overdue, stok kritis, persetujuan pending.",

    {},

    async () => asText(await dccFetch("/api/ai/kpi-overview")),

  );



  server.tool(

    "get_overdue_tasks",

    "Daftar tugas yang sudah melewati tenggat (overdue) beserta assignee dan konteks proyek/ruangan.",

    {

      limit: limitSchema.describe("Default 20, maks 50"),

    },

    async ({ limit }) =>

      asText(

        await dccFetch(`/api/ai/tasks/overdue${buildQuery({ limit })}`),

      ),

  );



  server.tool(

    "get_inventory_alerts",

    "SKU dengan stok rendah atau kritis yang perlu perhatian logistik.",

    {

      severity: z

        .enum(["all", "critical", "low"])

        .optional()

        .describe("Filter: all (default), critical, low"),

      limit: limitSchema.describe("Default 30, maks 50"),

    },

    async ({ severity, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/inventory/alerts${buildQuery({ severity, limit })}`,

        ),

      ),

  );



  server.tool(

    "list_rooms",

    "Daftar ruangan kerja DCC yang dapat diakses (nama, brand, section).",

    {},

    async () => asText(await dccFetch("/api/ai/rooms")),

  );



  server.tool(

    "summarize_workspaces",

    "Ringkasan workload semua ruangan: overdue, in progress, tugas aktif per ruang.",

    {},

    async () => asText(await dccFetch("/api/ai/workspaces/summary")),

  );



  server.tool(

    "analyze_room_workload",

    "Analisis mendalam satu ruangan: distribusi status, overdue, deadline minggu ini, insight.",

    { roomNameOrId: roomNameSchema },

    async ({ roomNameOrId }) =>

      asText(

        await dccFetch(

          `/api/ai/rooms/workload${buildQuery({ roomNameOrId })}`,

        ),

      ),

  );



  server.tool(

    "get_kanban_board",

    "Papan Kanban ruangan: kolom status + daftar tugas (maks 15 per kolom).",

    {

      roomNameOrId: roomNameSchema,

      processPhaseNameOrId: z

        .string()

        .optional()

        .describe(

          'Fase proses brand, mis. "Brand & Design". Ruangan HQ/Team tanpa brand: abaikan.',

        ),

    },

    async ({ roomNameOrId, processPhaseNameOrId }) =>

      asText(

        await dccFetch(

          `/api/ai/kanban${buildQuery({ roomNameOrId, processPhaseNameOrId })}`,

        ),

      ),

  );



  server.tool(

    "get_user_tasks",

    "Tugas milik satu user (PIC): jumlah per status + daftar judul tugas. Wajib isi userNameOrEmailOrId (nama, email, atau ID).",

    {

      userNameOrEmailOrId: z

        .string()

        .min(1)

        .describe("Nama, email, atau user ID — contoh: Budi, budi@perusahaan.com"),

      status: z

        .enum([

          "TODO",

          "IN_PROGRESS",

          "OVERDUE",

          "DONE",

          "BLOCKED",

          "IN_REVIEW",

        ])

        .optional()

        .describe("Filter satu status saja (opsional)"),

      includeDone: z

        .boolean()

        .optional()

        .describe("Sertakan tugas DONE (default false, hanya tugas aktif)"),

      limit: z

        .number()

        .int()

        .min(1)

        .max(100)

        .optional()

        .describe("Default 50, maks 100"),

    },

    async ({ userNameOrEmailOrId, status, includeDone, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/users/tasks${buildQuery({ userNameOrEmailOrId, status, includeDone, limit })}`,

        ),

      ),

  );



  server.tool(

    "get_users_task_overview",

    "Beban tim / workload semua user: jumlah tugas aktif per orang (overdue, blocked, in progress, todo) + sample judul tugas jika includeTaskTitles=true. Tool utama untuk 'siapa paling sibuk?', 'beban tim', 'workload PIC', atau 'PIC siapa saja?'. Untuk daftar lengkap satu orang pakai get_user_tasks.",

    {

      includeTaskTitles: z

        .boolean()

        .optional()

        .describe("Sertakan sample judul tugas per user (default false)"),

      tasksPerUser: z

        .number()

        .int()

        .min(1)

        .max(20)

        .optional()

        .describe("Jumlah judul tugas per user jika includeTaskTitles=true (default 8)"),

      limit: z

        .number()

        .int()

        .min(1)

        .max(80)

        .optional()

        .describe("Maks user yang dikembalikan (default 50)"),

      activeOnly: z

        .boolean()

        .optional()

        .describe("Hanya tugas non-DONE (default true)"),

    },

    async ({ includeTaskTitles, tasksPerUser, limit, activeOnly }) =>

      asText(

        await dccFetch(

          `/api/ai/users/task-overview${buildQuery({ includeTaskTitles, tasksPerUser, limit, activeOnly })}`,

        ),

      ),

  );



  server.tool(

    "list_tasks",

    "Cari tugas dengan filter ruangan, status, judul, atau PIC (assigneeNameOrEmailOrId). Untuk 'tugas user X' lebih mudah pakai get_user_tasks.",

    {

      roomNameOrId: z.string().optional().describe("Filter ruangan (opsional)"),

      assigneeNameOrEmailOrId: z

        .string()

        .optional()

        .describe("Filter PIC — nama, email, atau user ID"),

      status: z

        .enum([

          "TODO",

          "IN_PROGRESS",

          "OVERDUE",

          "DONE",

          "BLOCKED",

          "IN_REVIEW",

        ])

        .optional(),

      search: z.string().optional().describe("Cari di judul tugas"),

      limit: limitSchema.describe("Default 30, maks 50"),

    },

    async ({ roomNameOrId, assigneeNameOrEmailOrId, status, search, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/tasks${buildQuery({ roomNameOrId, assigneeNameOrEmailOrId, status, search, limit })}`,

        ),

      ),

  );



  server.tool(

    "get_upcoming_deadlines",

    "Tugas dengan deadline mendatang (default 14 hari ke depan).",

    {

      daysAhead: z

        .number()

        .int()

        .min(1)

        .max(30)

        .optional()

        .describe("Hari ke depan (default 14)"),

      roomNameOrId: z.string().optional(),

      limit: limitSchema.describe("Default 25, maks 50"),

    },

    async ({ daysAhead, roomNameOrId, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/tasks/deadlines${buildQuery({ daysAhead, roomNameOrId, limit })}`,

        ),

      ),

  );



  server.tool(

    "get_task_detail",

    "Detail lengkap satu tugas: deskripsi, checklist, tags, PIC, fase.",

    {

      taskId: z.string().min(1).describe("ID tugas DCC"),

    },

    async ({ taskId }) =>

      asText(await dccFetch(`/api/ai/tasks/${encodeURIComponent(taskId)}`)),

  );



  server.tool(

    "list_room_members",

    "Daftar anggota ruangan beserta peran (PIC potensial).",

    { roomNameOrId: roomNameSchema },

    async ({ roomNameOrId }) =>

      asText(

        await dccFetch(

          `/api/ai/rooms/members${buildQuery({ roomNameOrId })}`,

        ),

      ),

  );



  server.tool(

    "list_pending_task_approvals",

    "Tugas yang menunggu persetujuan CEO sebelum ditandai selesai.",

    { limit: limitSchema.describe("Default 20, maks 50") },

    async ({ limit }) =>

      asText(

        await dccFetch(`/api/ai/approvals/tasks${buildQuery({ limit })}`),

      ),

  );



  server.tool(

    "list_pending_finance_spend",

    "Pengajuan pengeluaran finance berstatus submitted — menunggu persetujuan.",

    { limit: limitSchema.describe("Default 20, maks 50") },

    async ({ limit }) =>

      asText(

        await dccFetch(

          `/api/ai/approvals/finance${buildQuery({ limit })}`,

        ),

      ),

  );



  server.tool(

    "get_schedule",

    "Jadwal umum (meeting/acara) mendatang di DCC.",

    {

      daysAhead: z

        .number()

        .int()

        .min(1)

        .max(30)

        .optional()

        .describe("Default 7 hari"),

      limit: limitSchema.describe("Default 30, maks 50"),

    },

    async ({ daysAhead, limit }) =>

      asText(

        await dccFetch(`/api/ai/schedule${buildQuery({ daysAhead, limit })}`),

      ),

  );



  server.tool(

    "get_attendance_summary",

    "Rekap absensi harian: check-in, sakit, izin, estimasi absent.",

    {

      date: z

        .string()

        .optional()

        .describe("Tanggal YYYY-MM-DD (default hari ini)"),

    },

    async ({ date }) =>

      asText(

        await dccFetch(

          `/api/ai/attendance/summary${buildQuery({ date })}`,

        ),

      ),

  );



  server.tool(

    "get_finance_summary",

    "Ringkasan finance bulan berjalan: revenue, expense, net, kas, AP/AR overdue.",

    {

      year: z.number().int().optional().describe("Tahun, mis. 2026"),

      month: z.number().int().min(1).max(12).optional().describe("Bulan 1-12"),

    },

    async ({ year, month }) =>

      asText(

        await dccFetch(

          `/api/ai/finance/summary${buildQuery({ year, month })}`,

        ),

      ),

  );



  server.tool(

    "search_room_wiki",

    "Cari halaman wiki/catatan keputusan di ruangan DCC (judul & isi).",

    {

      q: z.string().min(1).describe("Kata kunci pencarian"),

      roomNameOrId: z.string().optional().describe("Batasi ke satu ruangan"),

      limit: z

        .number()

        .int()

        .min(1)

        .max(30)

        .optional()

        .describe("Default 15, maks 30"),

    },

    async ({ q, roomNameOrId, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/wiki/search${buildQuery({ q, roomNameOrId, limit })}`,

        ),

      ),

  );



  server.tool(

    "get_wiki_page",

    "Baca isi lengkap satu halaman wiki ruangan (by page ID dari search_room_wiki).",

    {

      pageId: z.string().min(1).describe("ID halaman wiki"),

    },

    async ({ pageId }) =>

      asText(

        await dccFetch(

          `/api/ai/wiki/pages/${encodeURIComponent(pageId)}`,

        ),

      ),

  );



  server.tool(

    "list_room_documents",

    "Daftar file di Documents & Files ruangan DCC (terbaru dulu). Lanjutkan dengan get_room_document untuk baca isi.",

    {

      roomNameOrId: z

        .string()

        .optional()

        .describe("Filter satu ruangan (opsional)"),

      limit: z

        .number()

        .int()

        .min(1)

        .max(60)

        .optional()

        .describe("Default 30, maks 60"),

    },

    async ({ roomNameOrId, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/documents/list${buildQuery({ roomNameOrId, limit })}`,

        ),

      ),

  );



  server.tool(

    "search_room_documents",

    "Cari file di Documents & Files (judul, nama file, tag). Hasil berisi documentId — panggil get_room_document untuk baca isi.",

    {

      q: z.string().min(1).describe("Kata kunci pencarian"),

      roomNameOrId: z.string().optional().describe("Batasi ke satu ruangan"),

      limit: z

        .number()

        .int()

        .min(1)

        .max(40)

        .optional()

        .describe("Default 20, maks 40"),

    },

    async ({ q, roomNameOrId, limit }) =>

      asText(

        await dccFetch(

          `/api/ai/documents/search${buildQuery({ q, roomNameOrId, limit })}`,

        ),

      ),

  );



  server.tool(

    "get_room_document",

    "Baca isi teks dokumen upload (PDF, DOCX, TXT, CSV, JSON, HTML). Butuh documentId dari list_room_documents atau search_room_documents.",

    {

      documentId: z.string().min(1).describe("ID dokumen dari DCC"),

    },

    async ({ documentId }) =>

      asText(

        await dccFetch(

          `/api/ai/documents/${encodeURIComponent(documentId)}`,

        ),

      ),

  );



  const { registerStrategicTools } = await import("./register-strategic-tools.js");
  registerStrategicTools(server, {
    dccFetch,
    buildQuery,
    asText,
    limitSchema,
    roomNameSchema,
  });

  const { registerResearchTools } = await import("./register-research-tools.js");
  registerResearchTools(server, {
    dccFetch,
    buildQuery,
    asText,
    limitSchema,
  });

  const { registerSeoTools } = await import("./register-seo-tools.js");
  registerSeoTools(server, {
    dccFetch,
    buildQuery,
    asText,
    limitSchema,
  });

  // KOL Hub — hanya toolset `full` (profil research sudah return di atas).
  const { registerKolTools } = await import("./register-kol-tools.js");
  registerKolTools(server, {
    dccFetch,
    buildQuery,
    asText,
    limitSchema,
  });

  // Tool TULIS (draf jurnal finance) — mati secara default; lihat
  // `financeWriteStatus`. Profil research tidak pernah sampai ke sini.
  if (financeWriteStatus().enabled) {
    const { registerFinanceWriteTools } = await import(
      "./register-finance-write-tools.js"
    );
    registerFinanceWriteTools(server, { dccWrite, asText });
  }



  return server;

}



// ---------------------------------------------------------------------------

// Streamable HTTP transport + manajemen sesi

// ---------------------------------------------------------------------------



const HTTP_PORT = Number(process.env.MCP_HTTP_PORT ?? process.env.PORT ?? 3000);

const HTTP_HOST = process.env.MCP_HTTP_HOST ?? "0.0.0.0";

const HTTP_PATH = process.env.MCP_HTTP_PATH ?? "/mcp";

const HTTP_AUTH_TOKEN = process.env.MCP_HTTP_AUTH_TOKEN ?? "";



// Satu transport per sesi (session id -> transport).

const transports: Record<string, StreamableHTTPServerTransport> = {};



function sendJson(res: ServerResponse, status: number, body: unknown) {

  const payload = JSON.stringify(body);

  res.writeHead(status, { "Content-Type": "application/json" });

  res.end(payload);

}



function jsonRpcError(res: ServerResponse, status: number, message: string) {

  sendJson(res, status, {

    jsonrpc: "2.0",

    error: { code: -32000, message },

    id: null,

  });

}



function readBody(req: IncomingMessage): Promise<unknown> {

  return new Promise((resolve, reject) => {

    const chunks: Buffer[] = [];

    req.on("data", (chunk) => chunks.push(chunk as Buffer));

    req.on("end", () => {

      const raw = Buffer.concat(chunks).toString("utf8");

      if (!raw) return resolve(undefined);

      try {

        resolve(JSON.parse(raw));

      } catch (err) {

        reject(err);

      }

    });

    req.on("error", reject);

  });

}



function isAuthorized(req: IncomingMessage): boolean {

  if (!HTTP_AUTH_TOKEN) return true;

  const header = req.headers.authorization ?? "";

  const expected = `Bearer ${HTTP_AUTH_TOKEN}`;

  // Konstan-waktu: bearer ini kini juga menjaga tool tulis jurnal.
  const a = Buffer.from(header, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);

}



async function handlePost(req: IncomingMessage, res: ServerResponse) {

  let body: unknown;

  try {

    body = await readBody(req);

  } catch {

    return jsonRpcError(res, 400, "Bad Request: body JSON tidak valid.");

  }



  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  let transport: StreamableHTTPServerTransport | undefined;



  if (sessionId && transports[sessionId]) {

    // Sesi yang sudah ada.

    transport = transports[sessionId];

  } else if (!sessionId && isInitializeRequest(body)) {

    // Sesi baru: buat transport + server instance sendiri.

    transport = new StreamableHTTPServerTransport({

      sessionIdGenerator: () => randomUUID(),

      onsessioninitialized: (sid) => {

        transports[sid] = transport!;

      },

    });



    transport.onclose = () => {

      const sid = transport!.sessionId;

      if (sid && transports[sid]) delete transports[sid];

    };



    const server = await buildServer();

    await server.connect(transport);

  } else {

    return jsonRpcError(

      res,

      400,

      "Bad Request: session id tidak valid atau request bukan initialize.",

    );

  }



  await transport.handleRequest(req, res, body);

}



async function handleSessionRequest(req: IncomingMessage, res: ServerResponse) {

  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  if (!sessionId || !transports[sessionId]) {

    return jsonRpcError(res, 400, "Bad Request: session id tidak dikenal.");

  }

  await transports[sessionId].handleRequest(req, res);

}



function main() {

  requireConfig();



  const httpServer = createServer(async (req, res) => {

    try {

      const url = new URL(req.url ?? "/", `http://${req.headers.host ?? HTTP_HOST}`);



      // Health check — tidak butuh auth.

      if (req.method === "GET" && url.pathname === "/health") {

        return sendJson(res, 200, { status: "ok", transport: "streamable-http" });

      }



      if (url.pathname !== HTTP_PATH) {

        return jsonRpcError(res, 404, "Not Found.");

      }



      if (!isAuthorized(req)) {

        res.setHeader("WWW-Authenticate", "Bearer");

        return jsonRpcError(res, 401, "Unauthorized: token bearer wajib.");

      }



      switch (req.method) {

        case "POST":

          return await handlePost(req, res);

        case "GET":

        case "DELETE":

          return await handleSessionRequest(req, res);

        default:

          res.setHeader("Allow", "GET, POST, DELETE");

          return jsonRpcError(res, 405, "Method Not Allowed.");

      }

    } catch (err) {

      console.error("[dcc-mcp] request error:", err);

      if (!res.headersSent) jsonRpcError(res, 500, "Internal Server Error.");

    }

  });



  httpServer.listen(HTTP_PORT, HTTP_HOST, () => {

    console.error(

      `[dcc-mcp] Streamable HTTP transport listening di http://${HTTP_HOST}:${HTTP_PORT}${HTTP_PATH}` +

        ` toolset=${MCP_TOOLSET}` +

        (HTTP_AUTH_TOKEN ? " (bearer auth aktif)" : " (tanpa auth)"),

    );

    const write = financeWriteStatus();
    if (write.enabled) {
      console.error("[dcc-mcp] tool tulis draf jurnal finance: AKTIF");
    } else if (DCC_AI_FINANCE_WRITE_TOKEN) {
      console.warn(`[dcc-mcp] PERINGATAN: ${write.reason}.`);
    }

  });

}



main();


