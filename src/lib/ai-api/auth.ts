import { timingSafeEqual } from "node:crypto";
import { UserRole } from "@prisma/client";

/** Role efektif untuk filter data AI — ditetapkan server-side (bukan client). */
export type AiApiRole =
  | "CEO"
  | "ADMINISTRATOR"
  | "LOGISTICS"
  | "FINANCE"
  | "STUDIO"
  | "MARKET_ANALYST"
  | "ALL";

export type AiApiScope = "all" | "research";

export type AiApiCredential = {
  /** Nama aman untuk audit log; tidak pernah berisi token. */
  keyId: "primary" | "research-team";
  role: AiApiRole | null;
  scope: AiApiScope;
};

const ROLE_HEADER = "x-dcc-role";

const VALID_PRIMARY_ROLES = new Set<AiApiRole>([
  "CEO",
  "ADMINISTRATOR",
  "LOGISTICS",
  "FINANCE",
  "STUDIO",
  "ALL",
]);

/**
 * Role efektif ditetapkan server-side lewat `AI_READ_API_ROLE`, TERIKAT pada
 * token — bukan dipilih client. Header `x-dcc-role` diabaikan untuk otorisasi
 * kecuali `AI_READ_API_ALLOW_ROLE_HEADER=true` di-set eksplisit (dev/simulasi),
 * sehingga tidak ada eskalasi hak diam-diam ke CEO/ALL.
 *
 * Mengembalikan `null` bila `AI_READ_API_ROLE` tidak diset/invalid — dulu
 * default diam-diam ke "CEO", yang membuat token bersama yang bocor langsung
 * punya akses baca finance penuh (fail-open). Guard menolak request bila null.
 */
export function resolveAiApiRole(req: Request): AiApiRole | null {
  const configured = process.env.AI_READ_API_ROLE?.trim().toUpperCase();
  const base: AiApiRole | null =
    configured && VALID_PRIMARY_ROLES.has(configured as AiApiRole)
      ? (configured as AiApiRole)
      : null;

  if (process.env.AI_READ_API_ALLOW_ROLE_HEADER === "true") {
    const raw = req.headers.get(ROLE_HEADER)?.trim().toUpperCase();
    if (raw && VALID_PRIMARY_ROLES.has(raw as AiApiRole)) {
      return raw as AiApiRole;
    }
  }
  return base;
}

/** Bandingkan dua string rahasia secara konstan-waktu (anti timing attack). */
function secretEquals(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function isAiApiAuthorized(req: Request): boolean {
  return resolveAiApiCredential(req) !== null;
}

export function hasAiApiCredentialConfig(): boolean {
  return Boolean(
    process.env.AI_READ_API_TOKEN?.trim() ||
      process.env.AI_RESEARCH_API_TOKEN?.trim(),
  );
}

/**
 * Autentikasi token sekaligus mengikat scope di server.
 *
 * Token Research Team sengaja dicek lebih dulu. Jika operator tidak sengaja
 * mengisi kedua env dengan nilai yang sama, kredensial tersebut tetap jatuh ke
 * scope paling sempit (research), bukan memperoleh akses primary.
 */
export function resolveAiApiCredential(req: Request): AiApiCredential | null {
  const auth = req.headers.get("authorization") ?? "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!bearer) return null;

  const researchToken = process.env.AI_RESEARCH_API_TOKEN?.trim();
  if (researchToken && secretEquals(bearer, researchToken)) {
    return {
      keyId: "research-team",
      role: "MARKET_ANALYST",
      scope: "research",
    };
  }

  const primaryToken = process.env.AI_READ_API_TOKEN?.trim();
  if (primaryToken && secretEquals(bearer, primaryToken)) {
    return {
      keyId: "primary",
      role: resolveAiApiRole(req),
      scope: "all",
    };
  }

  return null;
}

/** Panjang minimum token tulis — menolak nilai lemah/placeholder (fail-closed). */
export const FINANCE_WRITE_TOKEN_MIN_LENGTH = 24;

/**
 * Token TULIS finance (`AI_FINANCE_WRITE_TOKEN`) — kredensial terpisah dari
 * token baca. Jalur tulis mati secara default: mengembalikan `null` (guard
 * membalas 503) bila env tidak diset, terlalu pendek, ATAU nilainya sama
 * dengan token baca/research. Aturan terakhir memastikan token baca yang
 * bocor atau dibagikan ke klien lain tidak pernah bisa menulis jurnal hanya
 * karena operator menyalin nilainya ke dua env.
 */
export function resolveFinanceWriteToken(): string | null {
  const token = process.env.AI_FINANCE_WRITE_TOKEN?.trim();
  if (!token || token.length < FINANCE_WRITE_TOKEN_MIN_LENGTH) return null;
  for (const other of [
    process.env.AI_READ_API_TOKEN?.trim(),
    process.env.AI_RESEARCH_API_TOKEN?.trim(),
  ]) {
    if (other && secretEquals(token, other)) return null;
  }
  return token;
}

export function isFinanceWriteEnabled(): boolean {
  return resolveFinanceWriteToken() !== null;
}

/** True hanya bila bearer request persis sama dengan token tulis finance. */
export function isFinanceWriteAuthorized(req: Request): boolean {
  const expected = resolveFinanceWriteToken();
  if (!expected) return false;
  const auth = req.headers.get("authorization") ?? "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return Boolean(bearer) && secretEquals(bearer, expected);
}

export function isAiApiPathAllowed(
  scope: AiApiScope,
  pathname: string,
): boolean {
  if (scope === "all") return true;
  return (
    pathname === "/api/ai/research" ||
    pathname.startsWith("/api/ai/research/")
  );
}

/**
 * Tugas, ruangan & wiki. LOGISTICS ikut sejak staf logistik punya ruang kerja
 * studio penuh (lihat `isStudioOrProjectManager` di `src/lib/roles.ts`) —
 * AI Agent in-app memetakan peran logistik ke sini dan harus melihat data
 * yang sama dengan yang dia lihat di UI.
 */
export function canViewTasks(role: AiApiRole): boolean {
  return (
    role === "ALL" ||
    role === "CEO" ||
    role === "ADMINISTRATOR" ||
    role === "STUDIO" ||
    role === "LOGISTICS"
  );
}

export function canViewInventory(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "LOGISTICS";
}

export function canViewApprovals(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO";
}

export function canViewFinancePending(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "FINANCE";
}

export function canViewFinanceSummary(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "FINANCE";
}

export function canViewSchedule(role: AiApiRole): boolean {
  return (
    role === "ALL" ||
    role === "CEO" ||
    role === "ADMINISTRATOR" ||
    role === "STUDIO" ||
    role === "FINANCE" ||
    role === "LOGISTICS"
  );
}

export function canViewAttendance(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "ADMINISTRATOR";
}

export function canViewRoomsWiki(role: AiApiRole): boolean {
  return canViewTasks(role) || role === "ALL";
}

export function canViewExecutive(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "ADMINISTRATOR";
}

export function canViewBrandPipeline(role: AiApiRole): boolean {
  return (
    role === "ALL" ||
    role === "CEO" ||
    role === "ADMINISTRATOR" ||
    role === "STUDIO" ||
    role === "LOGISTICS"
  );
}

export function canViewOrgUsers(role: AiApiRole): boolean {
  return role === "ALL" || role === "CEO" || role === "ADMINISTRATOR";
}

export function canViewResearch(role: AiApiRole): boolean {
  return (
    role === "ALL" ||
    role === "CEO" ||
    role === "ADMINISTRATOR" ||
    role === "MARKET_ANALYST"
  );
}

/** Akses baca Research Hub — MCP (AiApiRole) + AI Agent in-app (UserRole). */
export function canViewResearchHub(role: UserRole | AiApiRole): boolean {
  if (role === UserRole.MARKET_ANALYST || role === UserRole.PROJECT_MANAGER) {
    return true;
  }
  if (role === UserRole.CEO || role === UserRole.ADMINISTRATOR) return true;
  return canViewResearch(role as AiApiRole);
}

/**
 * Akses baca KOL Hub — MCP (AiApiRole) + AI Agent in-app (UserRole).
 * Mengikuti `canAccessLabKolHub` (= Brand Hub): CEO, Administrator, dan Brand
 * Manager (PROJECT_MANAGER). Role API `STUDIO` sengaja TIDAK termasuk karena
 * mencakup member umum (NORMAL_USER) — data rate & biaya KOL bersifat
 * komersial. Token Research tidak pernah sampai ke sini (scope path).
 */
export function canViewKol(role: UserRole | AiApiRole): boolean {
  if (role === UserRole.PROJECT_MANAGER) return true;
  return role === "ALL" || role === "CEO" || role === "ADMINISTRATOR";
}

/** Map header role ke label Prisma (untuk logging). */
export function aiRoleLabel(role: AiApiRole): string {
  if (role === "STUDIO") return UserRole.NORMAL_USER;
  return role;
}
