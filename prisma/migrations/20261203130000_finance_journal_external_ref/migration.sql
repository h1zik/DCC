-- Kunci idempotensi jurnal dari API tulis (MCP) — ADITIF SAJA, tanpa backfill.
-- "externalRef" NULL untuk semua jurnal lama dan semua jurnal yang dibuat dari
-- aplikasi, jadi tidak ada baris yang berubah dan angka laporan tidak bergeser.
-- Indeks unik aman dibuat: Postgres memperlakukan banyak NULL sebagai berbeda.

-- AlterTable
ALTER TABLE "FinanceJournalEntry" ADD COLUMN IF NOT EXISTS "externalRef" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FinanceJournalEntry_externalRef_key" ON "FinanceJournalEntry"("externalRef");
