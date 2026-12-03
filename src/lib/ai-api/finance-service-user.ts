import "server-only";

import { randomBytes } from "node:crypto";
import { EmploymentType, Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

/**
 * Akun layanan pemilik jurnal yang dibuat lewat API tulis (MCP).
 *
 * `FinanceJournalEntry.createdById` dan `FinanceAuditEvent.actorId` wajib
 * menunjuk baris `User`, jadi "Claude (MCP)" harus berupa akun sungguhan —
 * tetapi akun ini tidak pernah bisa dipakai login:
 * - `passwordHash` = bcrypt dari byte acak yang langsung dibuang;
 * - `deactivatedAt` terisi → login ditolak dan akun tidak ikut daftar pilih
 *   anggota, notifikasi, maupun absensi (semuanya memfilter akun nonaktif).
 *
 * Dibuat otomatis saat penulisan pertama, bukan lewat migrasi/seed, supaya
 * tidak ada data yang disisipkan ke produksi sebelum fiturnya benar-benar
 * dipakai.
 */
export const MCP_JOURNAL_USER_EMAIL = "claude-mcp@system.dominatus.local";
export const MCP_JOURNAL_USER_NAME = "Claude (MCP)";

/** Id akun layanan bila sudah ada — tanpa membuatnya. */
export async function findMcpJournalUserId(): Promise<string | null> {
  const row = await prisma.user.findUnique({
    where: { email: MCP_JOURNAL_USER_EMAIL },
    select: { id: true },
  });
  return row?.id ?? null;
}

/**
 * Id akun layanan; dibuat bila belum ada. Jangan panggil dari dalam
 * transaksi: `create` yang kalah balapan (P2002) akan membatalkan transaksi
 * pemanggil di Postgres.
 */
export async function ensureMcpJournalUserId(): Promise<string> {
  const existing = await findMcpJournalUserId();
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  try {
    const created = await prisma.user.create({
      data: {
        email: MCP_JOURNAL_USER_EMAIL,
        name: MCP_JOURNAL_USER_NAME,
        passwordHash,
        // Role terendah — tidak punya akses modul finance; kepemilikan jurnal
        // tidak bergantung pada role.
        role: UserRole.NORMAL_USER,
        employmentType: EmploymentType.FREELANCE,
        deactivatedAt: new Date(),
        bio: "Akun layanan: pembuat draf jurnal dari Claude lewat MCP. Tidak bisa login.",
      },
      select: { id: true },
    });
    return created.id;
  } catch (err) {
    // Dua permintaan pertama datang bersamaan — yang kalah ambil hasil pemenang.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const raced = await findMcpJournalUserId();
      if (raced) return raced;
    }
    throw err;
  }
}
