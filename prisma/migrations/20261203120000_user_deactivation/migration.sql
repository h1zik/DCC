-- Nonaktifkan akun (offboarding karyawan) — ADITIF SAJA, tanpa backfill.
-- "deactivatedAt" NULL = akun aktif (semua akun lama tetap aktif).
-- "sessionVersion" default 0 = cocok dengan JWT lama yang belum membawa versi,
-- jadi deploy ini tidak me-logout siapa pun.

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deactivatedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deactivatedById" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 0;
