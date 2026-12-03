import { cache } from "react";
import { prisma } from "@/lib/prisma";

/**
 * Status akses akun yang dicek ulang ke database pada SETIAP pembacaan sesi.
 *
 * Sesi DCC adalah JWT yang diperpanjang otomatis; tanpa cek ini token yang
 * sudah beredar tetap berlaku walau akunnya dinonaktifkan atau dihapus.
 * Dipanggil dari callback `jwt` di `src/lib/auth.ts`, sehingga seluruh
 * pemanggil `auth()` (halaman, server action, route API) ikut terlindungi.
 */
export type UserAccessState = {
  deactivatedAt: Date | null;
  sessionVersion: number;
};

/**
 * Sesi masih sah bila akunnya ada, tidak dinonaktifkan, dan versi sesi di
 * token sama dengan di database. Token lama (sebelum `sessionVersion` ada)
 * dianggap versi 0 — sama dengan default kolomnya.
 */
export function isSessionStillValid(
  row: UserAccessState | null | undefined,
  tokenSessionVersion: unknown,
): boolean {
  if (!row) return false;
  if (row.deactivatedAt) return false;
  const tokenVersion =
    typeof tokenSessionVersion === "number" ? tokenSessionVersion : 0;
  return tokenVersion === row.sessionVersion;
}

/**
 * Baca status akses dari database. `cache()` men-dedupe pembacaan dalam satu
 * render/aksi React; di luar itu (route handler) tiap panggilan = satu lookup
 * primary key.
 */
export const getUserAccessState = cache(
  async (userId: string): Promise<UserAccessState | null> =>
    prisma.user.findUnique({
      where: { id: userId },
      select: { deactivatedAt: true, sessionVersion: true },
    }),
);

/**
 * Untuk koneksi berumur panjang (SSE) yang hanya mengecek sesi saat
 * tersambung: akun masih ada dan belum dinonaktifkan. Sengaja tanpa
 * `cache()` agar selalu membaca nilai terbaru.
 */
export async function isUserAccessActive(userId: string): Promise<boolean> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { deactivatedAt: true },
  });
  return !!row && !row.deactivatedAt;
}
